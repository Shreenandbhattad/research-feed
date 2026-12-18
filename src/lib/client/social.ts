"use client";

import { useEffect, useSyncExternalStore } from "react";
import { feedItemSchema } from "../feed/schema";
import type { FeedItem } from "../feed/types";
import { searchTerm } from "../social/username";
import { useAuth } from "./auth";
import { toProfile, type PublicProfile } from "./profile-row";
import { getSupabase } from "./supabase";

export type Counts = { followers: number; following: number };
export type Relationship = { iFollow: boolean; followsMe: boolean };

export type Share = {
  id: string;
  item: FeedItem;
  questionStep?: string;
  response?: string;
  note: string | null;
  createdAt: string;
  readAt: string | null;
  sender: PublicProfile | null;
};

const PROFILE_COLUMNS = "id, username, display_name, avatar_url";
const NOT_SET_UP = "Accounts are not set up on this site yet.";

type Row = Record<string, unknown>;

export { toProfile, type PublicProfile };

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function profiles(rows: unknown[] | null, key?: string): PublicProfile[] {
  return (rows ?? [])
    .map((row) => toProfile(key ? (row as Row)[key] : row))
    .filter((profile): profile is PublicProfile => profile !== null);
}

function problem(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "That username is taken.";
  if (error.code === "23514") return "That is not allowed. Check the format and length.";
  if (error.code === "42501" || /row-level security/i.test(error.message)) return "You can only send to friends.";
  if (error.code === "P0001") return error.message;
  return "Something went wrong. Try again.";
}

export async function getProfileById(id: string): Promise<PublicProfile | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", id).maybeSingle();
  return toProfile(data);
}

export async function getProfileByUsername(username: string): Promise<PublicProfile | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("username", username).maybeSingle();
  return toProfile(data);
}

export async function setUsername(userId: string, username: string): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  const { error } = await supabase
    .from("profiles")
    .update({ username, updated_at: new Date().toISOString() })
    .eq("id", userId);
  return error ? problem(error) : null;
}

export async function usernameAvailable(username: string, myId: string): Promise<boolean | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { count, error } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("username", username)
    .neq("id", myId);
  if (error) return null;
  return (count ?? 0) === 0;
}

export async function searchProfiles(query: string, excludeId: string | null): Promise<PublicProfile[]> {
  const supabase = await getSupabase();
  const term = searchTerm(query);
  if (!supabase || term.length < 2) return [];
  let request = supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .not("username", "is", null)
    .or(`username.ilike.${term.replace(/ /g, "")}*,display_name.ilike.*${term}*`)
    .limit(20);
  if (excludeId) request = request.neq("id", excludeId);
  const { data } = await request;
  return profiles(data);
}

export async function getCounts(id: string): Promise<Counts> {
  const supabase = await getSupabase();
  if (!supabase) return { followers: 0, following: 0 };
  const [followers, following] = await Promise.all([
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", id),
    supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", id),
  ]);
  return { followers: followers.count ?? 0, following: following.count ?? 0 };
}

export async function getRelationship(me: string, other: string): Promise<Relationship> {
  const supabase = await getSupabase();
  if (!supabase || me === other) return { iFollow: false, followsMe: false };
  const { data } = await supabase
    .from("follows")
    .select("follower_id, following_id")
    .or(`and(follower_id.eq.${me},following_id.eq.${other}),and(follower_id.eq.${other},following_id.eq.${me})`);
  const rows = (data ?? []) as Row[];
  return {
    iFollow: rows.some((row) => row.follower_id === me),
    followsMe: rows.some((row) => row.follower_id === other),
  };
}

export async function follow(me: string, other: string): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  const { error } = await supabase.from("follows").insert({ follower_id: me, following_id: other });
  return error && error.code !== "23505" ? problem(error) : null;
}

export async function unfollow(me: string, other: string): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  const { error } = await supabase.from("follows").delete().eq("follower_id", me).eq("following_id", other);
  return error ? problem(error) : null;
}

export async function removeFollower(me: string, other: string): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  const { error } = await supabase.from("follows").delete().eq("follower_id", other).eq("following_id", me);
  return error ? problem(error) : null;
}

export async function listFollowers(id: string): Promise<PublicProfile[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data } = await supabase
    .from("follows")
    .select(`profile:profiles!follows_follower_id_fkey(${PROFILE_COLUMNS})`)
    .eq("following_id", id)
    .order("created_at", { ascending: false })
    .limit(500);
  return profiles(data, "profile");
}

export async function listFollowing(id: string): Promise<PublicProfile[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data } = await supabase
    .from("follows")
    .select(`profile:profiles!follows_following_id_fkey(${PROFILE_COLUMNS})`)
    .eq("follower_id", id)
    .order("created_at", { ascending: false })
    .limit(500);
  return profiles(data, "profile");
}

export function mutual(followers: PublicProfile[], following: PublicProfile[]): PublicProfile[] {
  const ids = new Set(followers.map((profile) => profile.id));
  return following.filter((profile) => ids.has(profile.id));
}

export function notFollowedBack(followers: PublicProfile[], following: PublicProfile[]): PublicProfile[] {
  const ids = new Set(following.map((profile) => profile.id));
  return followers.filter((profile) => !ids.has(profile.id));
}

export async function listFriends(id: string): Promise<PublicProfile[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("friends_of", { person: id });
  if (!error) return profiles(data as unknown[] | null);
  const [followers, following] = await Promise.all([listFollowers(id), listFollowing(id)]);
  return mutual(followers, following);
}

export async function sendShare(recipientIds: string[], item: FeedItem, note: string, questionStep?: string, response?: string): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  const cleanNote = note.trim().slice(0, 280) || null;
  // These fields live only on the inbox snapshot. feedItemSchema removes them
  // before a recipient can save the article or share it with someone else.
  const snapshot = questionStep ? { ...item, questionStep, response: response?.slice(0, 280) } : item;
  const rows = recipientIds.map((recipient_id) => ({ recipient_id, item: snapshot, note: cleanNote }));
  const { error } = await supabase.from("shares").insert(rows);
  return error ? problem(error) : null;
}

export async function loadInbox(me: string): Promise<Share[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data } = await supabase
    .from("shares")
    .select(`id, item, note, created_at, read_at, sender:profiles!shares_sender_id_fkey(${PROFILE_COLUMNS})`)
    .eq("recipient_id", me)
    .order("created_at", { ascending: false })
    .limit(100);
  const shares: Share[] = [];
  for (const row of (data ?? []) as Row[]) {
    const item = feedItemSchema.safeParse(row.item);
    if (!item.success || typeof row.id !== "string") continue;
    shares.push({
      id: row.id,
      item: item.data,
      questionStep: text((row.item as Row).questionStep) ?? undefined,
      response: text((row.item as Row).response)?.slice(0, 280),
      note: text(row.note),
      createdAt: String(row.created_at),
      readAt: text(row.read_at),
      sender: toProfile(row.sender),
    });
  }
  return shares;
}

export async function markRead(ids: string[]): Promise<void> {
  const supabase = await getSupabase();
  if (!supabase || ids.length === 0) return;
  await supabase.from("shares").update({ read_at: new Date().toISOString() }).in("id", ids);
  unread.set(0);
}

export async function deleteShare(id: string): Promise<void> {
  const supabase = await getSupabase();
  if (!supabase) return;
  await supabase.from("shares").delete().eq("id", id);
}

const unread = (() => {
  let value = 0;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next: number) => {
      if (next === value) return;
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
})();

export async function refreshUnread(me: string): Promise<void> {
  const supabase = await getSupabase();
  if (!supabase) return;
  const { count } = await supabase
    .from("shares")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", me)
    .is("read_at", null);
  unread.set(count ?? 0);
}

const POLL_MS = 60_000;

export function useUnreadShares(): number {
  const { status, account } = useAuth();
  const me = status === "signed-in" ? (account?.id ?? null) : null;
  useEffect(() => {
    if (!me) {
      unread.set(0);
      return;
    }
    void refreshUnread(me);
    const timer = setInterval(() => void refreshUnread(me), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshUnread(me);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [me]);
  return useSyncExternalStore(unread.subscribe, unread.get, () => 0);
}
