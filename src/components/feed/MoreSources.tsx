"use client";
import { useCallback, useState, useEffect, useRef } from "react";
import type { PublicProfile } from "@/lib/client/profile-row";
import type { FeedItem } from "@/lib/feed/types";
import { useLibrary } from "@/lib/client/library";
import { useMore, type Kind } from "@/lib/client/more";
import { PostCard } from "./PostCard";

type Props = {
  existing: FeedItem[];
  likes?: Map<string, PublicProfile[]>;
  kind: Kind;
  query?: string;
  recent?: boolean;
  active: boolean;
  onTopic: (text: string) => void;
  onExplore: (item: FeedItem) => void;
  ancestors?: string[];
  checked?: number;
};

export function MoreSources({
  existing,
  likes,
  kind,
  query = "",
  recent = false,
  active,
  onTopic,
  onExplore,
  ancestors,
  checked,
}: Props) {
  const { hiddenSet } = useLibrary();
  const [posts, setPosts] = useState<FeedItem[]>([]);
  const sentinel = useRef<HTMLDivElement>(null);
  const { load, busy, error, done } = useMore(kind, query, recent);
  const more = useCallback(
    () => load([...existing, ...posts], (rows) => setPosts((prev) => [...prev, ...rows])),
    [existing, posts, load],
  );
  useEffect(() => {
    if (!active || error || done || !sentinel.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void more();
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, [active, error, done, more]);
  const visible = posts.filter((p) => !hiddenSet.has(p.id) && !ancestors?.includes(p.id));
  return (
    <>
      {visible.map((item) => (
        <div key={item.id}>
          {checked && Date.parse(item.publishedAt ?? "") > checked && (
            <span className="mac-chip bg-mac-note">New since you caught up</span>
          )}
          <PostCard
            extended
            item={item}
            likedBy={likes?.get(item.id)}
            onTopic={onTopic}
            onExplore={onExplore}
          />
        </div>
      ))}
      <div ref={sentinel} aria-hidden />
      {busy && <div className="mac-progress" role="status" aria-label="Loading sources" />}
      {error && (
        <button className="mac-btn" onClick={() => void more()}>
          Load more sources
        </button>
      )}
      {done && (
        <p className="text-center text-sm text-mute">
          {visible.length || existing.length
            ? "You’re caught up for now."
            : "No matches yet. Try a broader topic."}
        </p>
      )}
    </>
  );
}
