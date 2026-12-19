"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { friendName, loadPortfolio, loadSharing, setSharing, useFriendLikes, type FriendLikeEntry, type Sharing, type Portfolio } from "@/lib/client/friend-likes";
import type { FeedItem } from "@/lib/feed/types";
import { Cover } from "../feed/Cover";
import { taste, useTaste } from "@/lib/client/taste";
import { isBroadTopic, topicLabel } from "@/lib/feed/topics";
import { Panel } from "../settings/Panel";

const SHOWN_LIKES = 6;
const SHOWN_TOPICS = 10;

function topicsOf(papers: FeedItem[]): { topic: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const paper of papers) {
    for (const topic of paper.topics.slice(0, 3)) {
      if (!isBroadTopic(topic)) counts.set(topic, (counts.get(topic) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, SHOWN_TOPICS)
    .map(([topic, count]) => ({ topic, count }));
}

function TopicChips({ likes }: { likes: FriendLikeEntry[] }) {
  const profile = useTaste();
  const topics = topicsOf(likes.map((like) => like.item));
  if (topics.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Topics">
      {topics.map(({ topic, count }) => {
        const followed = profile.anchors.some((anchor) => anchor.id === `topic:${topic}`);
        return (
          <li key={topic}>
            <button
              type="button"
              aria-pressed={followed}
              onClick={() => (followed ? taste.unfollowTopic(topic) : taste.followTopic(topic))}
              title={followed ? "Stop following this topic" : "Follow this topic too"}
              className={`mac-chip ${followed ? "bg-black text-white" : "hover:bg-black hover:text-white"}`}
            >
              #{topicLabel(topic)} <span className="opacity-60">{count}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function LikeList({ likes, showFriend }: { likes: FriendLikeEntry[]; showFriend: boolean }) {
  return (
    <ul className="flex flex-col">
      {likes.slice(0, SHOWN_LIKES).map((like) => (
        <li key={`${like.friend.id}-${like.item.id}`} className="border-b border-black/15 py-2 last:border-0">
          <a
            href={like.item.canonicalUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => taste.signal("open", like.item)}
            className="text-[14px] leading-snug font-semibold hover:underline"
          >
            {like.item.title}
          </a>
          <p className="text-[13px] text-mute">
            {showFriend ? `${friendName(like.friend)} liked this` : (like.item.publisher ?? like.item.origin.label)}
          </p>
        </li>
      ))}
    </ul>
  );
}

function InterestChips({ topics }: { topics: string[] }) {
  const profile = useTaste();
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Top interests">
      {topics.map((topic) => {
        const followed = profile.anchors.some((anchor) => anchor.id === `topic:${topic}`);
        return (
          <li key={topic}>
            <button
              type="button"
              aria-pressed={followed}
              onClick={() => (followed ? taste.unfollowTopic(topic) : taste.followTopic(topic))}
              title={followed ? "Stop following this topic" : "Follow this topic too"}
              className={`mac-chip ${followed ? "bg-black text-white" : "hover:bg-black hover:text-white"}`}
            >
              #{topicLabel(topic)}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function reelOrPaper(item: FeedItem): { href: string; internal: boolean } {
  if (!item.explainer) return { href: item.canonicalUrl, internal: false };
  const params = new URLSearchParams({ start: item.id });
  return { href: `/reels?${params.toString()}`, internal: true };
}

function PaperTile({ item }: { item: FeedItem }) {
  const poster = item.explainer?.poster ?? item.thumbnailUrl;
  const target = reelOrPaper(item);
  const inner = (
    <>
      {poster ? (
        <>
          <Image src={poster} alt="" fill sizes="200px" className="object-cover" />
          <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-black/70 px-1.5 py-1 text-[13px] leading-tight font-semibold text-white">
            {item.title}
          </span>
        </>
      ) : (
        <Cover item={item} compact />
      )}
    </>
  );
  return (
    <li className="relative aspect-square border-2 border-black bg-black shadow-[2px_2px_0_#000]" title={item.title}>
      {target.internal ? (
        <Link href={target.href} className="relative block size-full overflow-hidden">
          {inner}
        </Link>
      ) : (
        <a
          href={target.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => taste.signal("open", item)}
          className="relative block size-full overflow-hidden"
        >
          {inner}
        </a>
      )}
    </li>
  );
}

export function FriendTastePanel({ friendId, name }: { friendId: string; name: string }) {
  const [portfolio, setPortfolio] = useState<Portfolio | null | undefined>(undefined);
  const [tab, setTab] = useState<"saved" | "liked">("saved");

  useEffect(() => {
    let cancelled = false;
    void loadPortfolio(friendId).then((value) => {
      if (!cancelled) setPortfolio(value);
    });
    return () => {
      cancelled = true;
    };
  }, [friendId]);

  if (portfolio === undefined) {
    return (
      <Panel title="Portfolio">
        <div className="mac-progress w-full" />
      </Panel>
    );
  }
  if (!portfolio || !portfolio.shared) {
    return (
      <Panel title="Portfolio">
        <p className="text-[13px] text-mute">{name} has not shared anything yet. Interests, saves and likes show here once they do.</p>
      </Panel>
    );
  }
  const interests = portfolio.interests.length > 0 ? portfolio.interests : topicsOf([...portfolio.saved, ...portfolio.liked]).map((entry) => entry.topic);
  const shown = tab === "saved" ? portfolio.saved : portfolio.liked;
  return (
    <Panel title="Portfolio">
      <div className="flex flex-col gap-4">
        {interests.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-[14px] font-bold">Top interests</p>
            <InterestChips topics={interests} />
            <p className="text-[13px] text-mute">Tap a topic to follow it too.</p>
          </div>
        )}
        <div className="flex flex-col gap-2">
          <div role="tablist" aria-label="Papers" className="flex gap-1">
            {(["saved", "liked"] as const).map((key) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className="mac-tab">
                {key === "saved" ? `Saved ${portfolio.saved.length}` : `Liked ${portfolio.liked.length}`}
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <p className="text-[13px] text-mute">Nothing here yet.</p>
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {shown.map((item) => (
                <PaperTile key={item.id} item={item} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  );
}

export function FriendsPicksPanel() {
  const friends = useFriendLikes();
  if (friends.status !== "ready" || friends.likes.length === 0) return null;
  return (
    <Panel title="Your friends are reading">
      <div className="flex flex-col gap-3">
        <TopicChips likes={friends.likes} />
        <LikeList likes={friends.likes} showFriend />
        <p className="text-[13px] text-mute">Papers your friends like also rank higher in your feed.</p>
      </div>
    </Panel>
  );
}

export function ShareLikesToggle({ userId }: { userId: string }) {
  const [on, setOn] = useState<Sharing | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadSharing(userId).then((value) => {
      if (!cancelled) setOn(value);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (on === null) return null;

  const change = async (next: Sharing) => {
    setBusy(true);
    setProblem(null);
    const error = await setSharing(userId, next);
    setBusy(false);
    if (error) setProblem(error);
    else setOn(next);
  };

  return (
    <div className="mt-3 flex flex-col gap-1">
      {on.followers !== null && (
        <>
          <label className="flex items-center gap-2 text-[13px] font-semibold">
            <input type="checkbox" checked={on.followers} disabled={busy}
              onChange={(event) => void change({...on, followers:event.target.checked})} />
            Show my likes to followers
          </label>
          <p className="text-[13px] text-mute">
            Anyone who follows you can see your recent likes on For You, including posts you already liked.
          </p>
        </>
      )}
      <label className="mt-2 flex items-center gap-2 text-[13px] font-semibold">
        <input type="checkbox" checked={on.friends} disabled={busy}
          onChange={(event) => void change({...on, friends:event.target.checked})} />
        Share my portfolio with friends
      </label>
      <p className="text-[13px] text-mute">
        People you follow who follow you back can see your interests, saves and likes. Your likes can appear on their For You feed.
      </p>
      {busy && <p role="status" className="text-[13px]">Saving…</p>}
      {problem && <p role="alert" className="text-[13px] font-semibold text-mac-red">{problem}</p>}
    </div>
  );
}
