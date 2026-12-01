"use client";

import { useEffect, useState } from "react";
import { friendName, loadSharing, setSharing, useFriendLikes, type FriendLikeEntry } from "@/lib/client/friend-likes";
import { taste, useTaste } from "@/lib/client/taste";
import { isBroadTopic, topicLabel } from "@/lib/feed/topics";
import { Panel } from "../settings/Panel";

const SHOWN_LIKES = 6;
const SHOWN_TOPICS = 10;

function topicsOf(likes: FriendLikeEntry[]): { topic: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const like of likes) {
    for (const topic of like.item.topics.slice(0, 3)) {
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
  const topics = topicsOf(likes);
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
          <p className="text-[12px] text-mute">
            {showFriend ? `${friendName(like.friend)} liked this` : (like.item.publisher ?? like.item.origin.label)}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function FriendTastePanel({ friendId }: { friendId: string }) {
  const friends = useFriendLikes();
  if (friends.status !== "ready") return null;
  const likes = friends.likes.filter((like) => like.friend.id === friendId);
  return (
    <Panel title="What they like">
      {likes.length === 0 ? (
        <p className="text-[13px] text-mute">Nothing shared yet. Likes show here when your friend shares them.</p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[13px] text-mute">Topics they like. Tap one to follow it too.</p>
          <TopicChips likes={likes} />
          <LikeList likes={likes} showFriend={false} />
        </div>
      )}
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
        <p className="text-[12px] text-mute">Papers your friends like also rank higher in your feed.</p>
      </div>
    </Panel>
  );
}

export function ShareLikesToggle({ userId }: { userId: string }) {
  const [on, setOn] = useState<boolean | null>(null);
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

  const change = async (next: boolean) => {
    setBusy(true);
    setProblem(null);
    const error = await setSharing(userId, next);
    setBusy(false);
    if (error) setProblem(error);
    else setOn(next);
  };

  return (
    <div className="mt-3 flex flex-col gap-1">
      <label className="flex items-center gap-2 text-[13px] font-semibold">
        <input type="checkbox" checked={on} disabled={busy} onChange={(event) => void change(event.target.checked)} />
        Share what I like with friends
      </label>
      <p className="text-[12px] text-mute">
        Only friends who follow you back can see your likes. They help pick papers for each other. Turning this off removes
        your shared likes.
      </p>
      {problem && <p className="text-[12px] font-semibold text-mac-red">{problem}</p>}
    </div>
  );
}
