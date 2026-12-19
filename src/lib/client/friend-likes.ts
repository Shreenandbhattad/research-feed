"use client";

import { useEffect, useSyncExternalStore } from "react";
import { followerLikes, indexFeedLikes } from "../social/feed-likes";
import { feedItemSchema } from "../feed/schema";
import type { FeedItem } from "../feed/types";
import { buildSocial, EMPTY_SOCIAL, type FriendLike, type Social } from "../reco/social";
import { useAuth } from "./auth";
import { topInterests } from "../reco/profile";
import { libraryStore } from "./library";
import { tasteStore } from "./taste";
import { listFriends, type PublicProfile } from "./social";
import { getSupabase } from "./supabase";

export type FriendLikeEntry = { friend: PublicProfile; item: FeedItem; at: number };

export type FriendsState = {
  status: "idle" | "loading" | "ready" | "unavailable";
  likes: FriendLikeEntry[];
  byItem: Map<string, PublicProfile[]>;
  social: Social;
  loadedAt: number;
};

const SYNC_DELAY_MS = 1000;
const FRESH_MS = 60_000;
const MAX_FRIEND_ROWS = 400;
const MAX_PUSH = 300;
const MAX_INTERESTS = 8;
const PORTFOLIO_ITEMS = 60;
const IDLE: FriendsState = { status: "idle", likes: [], byItem: new Map(), social: EMPTY_SOCIAL, loadedAt: 0 };

let friendsState: FriendsState = IDLE;
let friendsOwner: string | null = null;
let loading: Promise<void> | null = null;
export type Sharing = { friends: boolean; followers: boolean | null };
let followerSharingAvailable: boolean | undefined;
let sharing: (Sharing & { userId: string }) | null = null;

function allows(userId: string, table: "likes" | "saves" | "interests") {
  return sharing?.userId === userId && (sharing.friends || (table === "likes" && sharing.followers === true));
}
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function setFriends(next: FriendsState) {
  friendsState = next;
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function friendName(friend: PublicProfile): string {
  return friend.displayName ?? (friend.username ? `@${friend.username}` : "A friend");
}

function likeRow(item: FeedItem) {
  return { item_id: item.id, title: item.title.slice(0, 400), topics: item.topics.slice(0, 8), item };
}

export async function loadSharing(userId: string): Promise<Sharing | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  // A profile without the optional follower migration still supports mutual friends.
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error || !data || typeof data.share_likes !== "boolean") return null;
  followerSharingAvailable = typeof data.share_likes_with_followers === "boolean";
  return { friends: data.share_likes, followers: data.share_likes_with_followers ?? null };
}

async function pushItems(userId: string, table: "likes" | "saves", items: FeedItem[]): Promise<void> {
  const supabase = await getSupabase();
  if (!supabase || !allows(userId, table)) return;
  const { data, error } = await supabase.from(table).select("item_id").eq("user_id", userId).limit(2000);
  if (error || !allows(userId, table)) return;
  const remote = new Set((data ?? []).map((row) => String(row.item_id)));
  const local = new Set(items.map((item) => item.id));
  const added = items.filter((item) => !remote.has(item.id));
  const removed = [...remote].filter((id) => !local.has(id));
  if (added.length > 0) {
    const { error: insertError } = await supabase.from(table).upsert(
      added.map((item) => ({ ...likeRow(item), user_id: userId })),
      { onConflict: "user_id,item_id", ignoreDuplicates: true },
    );
    if (insertError) console.warn(`[${table}] sync failed: ${insertError.message}`);
  }
  if (removed.length > 0) await supabase.from(table).delete().eq("user_id", userId).in("item_id", removed);
}

async function pushInterests(userId: string): Promise<void> {
  const supabase = await getSupabase();
  if (!supabase || !allows(userId, "interests")) return;
  const topics = topInterests(tasteStore.get(), MAX_INTERESTS).map((entry) => entry.topic);
  await supabase.from("interests").upsert({ user_id: userId, topics, updated_at: new Date().toISOString() });
}

async function pushLikes(userId: string): Promise<void> {
  const library = libraryStore.get();
  await Promise.all([
    pushItems(userId, "likes", Object.values(library.liked).slice(0, MAX_PUSH)),
    pushItems(userId, "saves", Object.values(library.saved).slice(0, MAX_PUSH)),
    pushInterests(userId),
  ]);
}

export async function setSharing(userId: string, next: Sharing): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return "Accounts are not set up on this site yet.";
  const patch = {
    share_likes: next.friends,
    ...(next.followers !== null && { share_likes_with_followers: next.followers }),
  };
  const { error, data } = await supabase.from("profiles").update(patch).eq("id", userId).select("id").single();
  if (error || !data) return "Could not change this setting. Try again.";
  sharing = { userId, ...next };
  await Promise.all([
    next.friends || next.followers ? pushLikes(userId) : supabase.from("likes").delete().eq("user_id", userId),
    ...(!next.friends
      ? ["saves", "interests"].map((table) => supabase.from(table).delete().eq("user_id", userId))
      : []),
  ]);
  return null;
}

async function fetchFriendLikes(userId: string): Promise<FriendsState> {
  const supabase = await getSupabase();
  if (!supabase) return { ...IDLE, status: "unavailable" };
  const readFollowers = async () => {
    if (followerSharingAvailable === undefined) await loadSharing(userId);
    if (!followerSharingAvailable) return [];
    const { data } = await supabase.rpc("following_feed_likes");
    return followerLikes(data);
  };
  const [friends, shared] = await Promise.all([listFriends(userId), readFollowers()]);
  const byId = new Map(friends.map((friend) => [friend.id, friend]));
  const { data, error } = friends.length
    ? await supabase
        .from("likes")
        .select("user_id, item, created_at")
        .in(
          "user_id",
          friends.map((friend) => friend.id),
        )
        .order("created_at", { ascending: false })
        .limit(MAX_FRIEND_ROWS)
    : { data: [], error: null };
  if (error && !shared.length) return { ...IDLE, status: "unavailable" };
  const likes: FriendLikeEntry[] = [];
  for (const row of data ?? []) {
    const friend = byId.get(String(row.user_id));
    const parsed = feedItemSchema.safeParse(row.item);
    const at = Date.parse(String(row.created_at));
    if (friend && parsed.success && !Number.isNaN(at)) likes.push({ friend, item: parsed.data, at });
  }
  const signals: FriendLike[] = likes.map((like) => ({
    itemId: like.item.id,
    friend: like.friend.id,
    topics: like.item.topics,
    at: like.at,
  }));
  const byItem = indexFeedLikes(userId, [
    ...shared,
    ...likes.map(({ friend, item, at }) => ({ friend, itemId: item.id, at })),
  ]);
  for (const like of shared) {
    signals.push({ itemId: like.itemId, friend: like.friend.id, topics: [], at: like.at });
  }
  // Ranking needs only the number of distinct people. Keep names and profile IDs on this device.
  const social = buildSocial(signals, Date.now());
  for (const [id, people] of Object.entries(social.items)) {
    social.items[id] = people.map((_, index) => String(index + 1));
  }
  return { status: "ready", likes, byItem, social, loadedAt: Date.now() };
}

export function invalidateFriendLikes() {
  friendsOwner = null;
  loading = null;
  setFriends(IDLE);
}

export function refreshFriendLikes(userId: string, force = false): Promise<void> {
  if (friendsOwner !== userId || force) {
    friendsOwner = userId;
    loading = null;
    setFriends(IDLE);
  }
  if (friendsState.status === "ready" && Date.now() - friendsState.loadedAt < FRESH_MS)
    return Promise.resolve();
  if (loading) return loading;
  if (friendsState.status === "idle") setFriends({ ...friendsState, status: "loading" });
  const pending = fetchFriendLikes(userId)
    .then((next) => {
      if (loading === pending) setFriends(next);
    })
    .catch(() => {
      if (loading === pending) setFriends({ ...IDLE, status: "unavailable" });
    })
    .finally(() => {
      if (loading === pending) loading = null;
    });
  loading = pending;
  return pending;
}

export function useFriendLikes(): FriendsState {
  const { account } = useAuth();
  const userId = account?.id;
  const state = useSyncExternalStore(
    subscribe,
    () => (friendsOwner === userId ? friendsState : IDLE),
    () => IDLE,
  );
  useEffect(() => {
    if (!userId) return;
    const refresh = () => {
      if (!document.hidden) void refreshFriendLikes(userId);
    };
    refresh();
    const timer = setInterval(refresh, FRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [userId]);
  return state;
}

export function useLikeSync(libraryReady: boolean) {
  const { status, account } = useAuth();
  const userId = status === "signed-in" ? (account?.id ?? null) : null;

  useEffect(() => {
    if (!userId) {
      sharing = null;
      invalidateFriendLikes();
      return;
    }
    if (!libraryReady) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let topicTimer: ReturnType<typeof setTimeout> | null = null;
    const signature = () => {
      const library = libraryStore.get();
      return `${Object.keys(library.liked).join("|")}#${Object.keys(library.saved).join("|")}`;
    };
    let lastLiked = signature();
    let lastTopics = topInterests(tasteStore.get(), MAX_INTERESTS)
      .map((entry) => entry.topic)
      .join("|");

    void loadSharing(userId).then((on) => {
      if (!cancelled && on) {
        sharing = { userId, ...on };
        if (on.friends || on.followers) void pushLikes(userId);
      }
    });

    const unsubscribe = libraryStore.subscribe(() => {
      const liked = signature();
      if (liked === lastLiked) return;
      lastLiked = liked;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        void pushLikes(userId);
      }, SYNC_DELAY_MS);
    });

    const unsubscribeTaste = tasteStore.subscribe(() => {
      const topics = topInterests(tasteStore.get(), MAX_INTERESTS)
        .map((entry) => entry.topic)
        .join("|");
      if (topics === lastTopics) return;
      lastTopics = topics;
      if (topicTimer) clearTimeout(topicTimer);
      topicTimer = setTimeout(() => void pushInterests(userId), SYNC_DELAY_MS * 5);
    });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      if (topicTimer) clearTimeout(topicTimer);
      unsubscribe();
      unsubscribeTaste();
    };
  }, [userId, libraryReady]);
}

export type Portfolio = {
  interests: string[];
  saved: FeedItem[];
  liked: FeedItem[];
  shared: boolean;
};

function items(rows: unknown[] | null): FeedItem[] {
  return (rows ?? []).flatMap((row) => {
    const parsed = feedItemSchema.safeParse((row as { item?: unknown }).item);
    return parsed.success ? [parsed.data] : [];
  });
}

export async function loadPortfolio(friendId: string): Promise<Portfolio | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const [saves, likes, interests] = await Promise.all([
    supabase
      .from("saves")
      .select("item")
      .eq("user_id", friendId)
      .order("created_at", { ascending: false })
      .limit(PORTFOLIO_ITEMS),
    supabase
      .from("likes")
      .select("item")
      .eq("user_id", friendId)
      .order("created_at", { ascending: false })
      .limit(PORTFOLIO_ITEMS),
    supabase.from("interests").select("topics").eq("user_id", friendId).maybeSingle(),
  ]);
  if (saves.error && likes.error) return null;
  const topics = Array.isArray(interests.data?.topics)
    ? interests.data.topics.filter((topic: unknown): topic is string => typeof topic === "string")
    : [];
  const portfolio = { interests: topics, saved: items(saves.data), liked: items(likes.data) };
  return {
    ...portfolio,
    shared: portfolio.interests.length + portfolio.saved.length + portfolio.liked.length > 0,
  };
}
