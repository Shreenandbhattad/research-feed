"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchFeedPage, fetchRankedPage } from "@/lib/client/api";
import { friendSocial, useFriendLikes } from "@/lib/client/friend-likes";
import { seenCounts } from "@/lib/client/impressions";
import { useLibrary } from "@/lib/client/library";
import { hasTaste, tasteStore, useTaste } from "@/lib/client/taste";
import { currentDay } from "@/lib/reco/config";
import { sameFilter } from "@/lib/feed/filter";
import { topicLabel } from "@/lib/feed/topics";
import {
  EMPTY_FILTER,
  GENERATED_FILTER,
  SOURCE_TYPE_LABELS,
  VIDEO_FILTER,
  type FeedFilter,
  type FeedItem,
  type FeedPage,
  type SourceType,
  type TopicCount,
} from "@/lib/feed/types";
import { SEASONS } from "@/lib/seasons";
import { SeasonCard } from "../seasons/SeasonCard";
import { PostCard } from "./PostCard";
import { StoriesRow } from "./StoriesRow";
import { TasteSetup } from "./TasteSetup";

type Props = {
  initialPage: FeedPage | null;
  initialError: string | null;
  pageSize: number;
};

type Tab = { label: string; filter: Omit<FeedFilter, "topic"> };

function tabsFor(sourceTypes: SourceType[]): Tab[] {
  const tabs: Tab[] = [
    { label: "All posts", filter: EMPTY_FILTER },
    { label: "Reels", filter: VIDEO_FILTER },
    { label: "Sandbox", filter: GENERATED_FILTER },
  ];
  if (sourceTypes.length > 1) {
    for (const type of sourceTypes) {
      tabs.push({ label: SOURCE_TYPE_LABELS[type], filter: { ...EMPTY_FILTER, sourceTypes: [type] } });
    }
  }
  return tabs;
}

export function HomeFeed({ initialPage, initialError, pageSize }: Props) {
  const [filter, setFilter] = useState<FeedFilter>(EMPTY_FILTER);
  const [items, setItems] = useState<FeedItem[]>(initialPage?.items ?? []);
  const [nextCursor, setNextCursor] = useState<number | null>(initialPage ? initialPage.nextCursor : 0);
  const [topics, setTopics] = useState<TopicCount[]>(initialPage?.topics ?? []);
  const [sourceTypes, setSourceTypes] = useState<SourceType[]>(initialPage?.sourceTypes ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const request = useRef<AbortController | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const { hiddenSet } = useLibrary();
  const profile = useTaste();
  const snapshot = useRef(profile);
  const day = useRef(currentDay());

  const visible = useMemo(() => items.filter((item) => !hiddenSet.has(item.id)), [items, hiddenSet]);
  const tabs = useMemo(() => tabsFor(sourceTypes), [sourceTypes]);

  const loadMore = useCallback(async () => {
    if (request.current || nextCursor === null) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(null);
    try {
      const page = filter.generatedOnly
        ? await fetchFeedPage(nextCursor, pageSize, filter, controller.signal)
        : await fetchRankedPage(snapshot.current, nextCursor, pageSize, filter, day.current, controller.signal, friendSocial(), seenCounts());
      if (controller.signal.aborted) return;
      setItems((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...page.items.filter((item) => !seen.has(item.id))];
      });
      setNextCursor(page.nextCursor);
      setTopics(page.topics);
      setSourceTypes(page.sourceTypes);
    } catch (loadError) {
      if (controller.signal.aborted) return;
      setError(loadError instanceof Error ? loadError.message : "Could not load more posts");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }, [nextCursor, pageSize, filter]);

  const loadMoreRef = useRef(loadMore);
  useEffect(() => {
    loadMoreRef.current = loadMore;
  }, [loadMore]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || error || nextCursor === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMoreRef.current();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [error, nextCursor, visible.length]);

  useEffect(() => () => request.current?.abort(), []);

  const personalise = useCallback(async () => {
    if (filter.generatedOnly) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    snapshot.current = tasteStore.get();
    try {
      const page = await fetchRankedPage(snapshot.current, 0, pageSize, filter, day.current, controller.signal, friendSocial(), seenCounts());
      if (controller.signal.aborted) return;
      setItems(page.items);
      setNextCursor(page.nextCursor);
      setTopics(page.topics);
      setSourceTypes(page.sourceTypes);
      setError(null);
    } catch (loadError) {
      if (!controller.signal.aborted) setError(loadError instanceof Error ? loadError.message : "Could not load the feed");
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [filter, pageSize]);

  const personaliseRef = useRef(personalise);
  useEffect(() => {
    personaliseRef.current = personalise;
  }, [personalise]);

  useEffect(() => {
    if (hasTaste(tasteStore.get())) void personaliseRef.current();
  }, []);

  const friends = useFriendLikes();
  const appliedFriends = useRef(0);
  useEffect(() => {
    if (friends.status !== "ready" || friends.loadedAt === appliedFriends.current) return;
    const first = appliedFriends.current === 0;
    appliedFriends.current = friends.loadedAt;
    const hasFriends = Object.keys(friends.social.items).length > 0 || Object.keys(friends.social.topics).length > 0;
    if (first && hasFriends) void personaliseRef.current();
  }, [friends]);

  const changeFilter = useCallback(
    (next: FeedFilter) => {
      if (sameFilter(next, filter)) return;
      request.current?.abort();
      request.current = null;
      snapshot.current = tasteStore.get();
      setFilter(next);
      setItems([]);
      setNextCursor(0);
      setError(null);
      setLoading(false);
      topRef.current?.scrollIntoView({ block: "start" });
    },
    [filter],
  );

  const selectTopic = useCallback((topic: string | null) => changeFilter({ ...filter, topic }), [changeFilter, filter]);

  const exhausted = nextCursor === null && !loading;
  const filtered = !sameFilter(filter, EMPTY_FILTER);

  return (
    <div className="flex min-h-full flex-col">
      <div ref={topRef} />
      <StoriesRow topics={topics} active={filter.topic} onSelect={selectTopic} />

      <div role="tablist" aria-label="Post types" className="flex gap-1 overflow-x-auto border-b-2 border-black bg-plat px-3 pt-2 no-scrollbar">
        {tabs.map((tab) => {
          const next = { ...tab.filter, topic: filter.topic };
          const selected = sameFilter(next, filter);
          return (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => changeFilter(next)}
              className="mac-tab -mb-[2px]"
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="mac-dither flex flex-1 flex-col gap-6 bg-[#e9e9e9] px-3 py-5 sm:px-6">
        {filter.topic && (
          <div className="mac-card flex items-center justify-between gap-3 bg-mac-note px-3 py-2">
            <p className="text-[15px] font-semibold">Showing #{topicLabel(filter.topic)}</p>
            <button type="button" className="mac-btn !py-0.5 !text-[13px]" onClick={() => selectTopic(null)}>
              Clear
            </button>
          </div>
        )}

        {!filtered && SEASONS.map((season) => <SeasonCard key={season.slug} season={season} />)}

        {!filtered && !hasTaste(profile) && <TasteSetup topics={topics} onDone={() => void personalise()} />}

        {visible.map((item) => (
          <PostCard key={item.id} item={item} onTopic={selectTopic} />
        ))}

        <div ref={sentinelRef} aria-hidden="true" />

        {loading && (
          <div className="mac-card mx-auto flex w-full max-w-[280px] flex-col items-center gap-3 px-5 py-4" role="status">
            <p className="text-[15px] font-semibold">Fetching posts</p>
            <div className="mac-progress w-full" />
          </div>
        )}

        {error && !loading && (
          <div className="mac-card flex flex-col gap-3 p-4" role="alert">
            <p className="text-[17px] font-bold">Could not load the feed</p>
            <p className="text-[13px] text-mute">{error}</p>
            <button type="button" className="mac-btn mac-btn-default w-fit" onClick={() => void loadMore()}>
              Try again
            </button>
          </div>
        )}

        {exhausted && !error && (
          <div className="mac-card flex flex-col items-center gap-3 p-5 text-center">
            <span className="mac-rainbow-v block h-6 w-7 border-2 border-black" aria-hidden="true" />
            <p className="text-[17px] font-bold">
              {visible.length === 0 ? "Nothing here yet" : "You are all caught up"}
            </p>
            <p className="text-[13px] text-mute">
              {visible.length === 0 && filtered
                ? "No posts match this view right now. Try another topic or tab."
                : "That is everything in your feed for now."}
            </p>
            <div className="flex gap-3">
              {filtered && (
                <button type="button" className="mac-btn" onClick={() => changeFilter(EMPTY_FILTER)}>
                  Show everything
                </button>
              )}
              {visible.length > 0 && (
                <button
                  type="button"
                  className="mac-btn"
                  onClick={() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                >
                  Back to top
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
