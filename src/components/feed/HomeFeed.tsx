"use client";

import { SearchView } from "../search/SearchView";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchRankedPage } from "@/lib/client/api";
import { useFriendLikes } from "@/lib/client/friend-likes";
import { seenCounts } from "@/lib/client/impressions";
import { useLibrary } from "@/lib/client/library";
import { hasTaste, tasteStore, useTaste } from "@/lib/client/taste";
import { currentDay } from "@/lib/reco/config";
import { sameFilter } from "@/lib/feed/filter";
import { topicLabel } from "@/lib/feed/topics";
import {
  EMPTY_FILTER,
  SOURCE_TYPE_LABELS,
  VIDEO_FILTER,
  type FeedFilter,
  type FeedItem,
  type FeedPage,
  type SourceType,
  type TopicCount,
} from "@/lib/feed/types";
import { useBranches, useSubscriptions } from "./ResearchStream";
import { Discovery, fields } from "./Discovery";
import { useDepth } from "@/lib/client/depth";
import { SavedQuestions } from "./SavedQuestions";
import { MoreSources } from "./MoreSources";
import { PostCard } from "./PostCard";
import { TasteSetup } from "./TasteSetup";

type Props = {
  initialPage: FeedPage | null;
  initialError: string | null;
  pageSize: number;
};

type Tab = { label: string; filter: Omit<FeedFilter, "topic"> };

function appendPage(current: FeedItem[], page: FeedPage) {
  const seen = new Set(current.map((item) => item.id));
  return [...current, ...page.items.filter((item) => !seen.has(item.id))];
}

function tabsFor(sourceTypes: SourceType[]): Tab[] {
  const tabs: Tab[] = [
    { label: "All posts", filter: EMPTY_FILTER },
    { label: "Reels", filter: VIDEO_FILTER },
  ];
  if (sourceTypes.length > 1) {
    for (const type of sourceTypes) {
      tabs.push({ label: SOURCE_TYPE_LABELS[type], filter: { ...EMPTY_FILTER, sourceTypes: [type] } });
    }
  }
  return tabs;
}

export function HomeFeed({ initialPage, initialError, pageSize }: Props) {
  const { level, ready } = useDepth();
  const friends = useFriendLikes();
  const { follows } = useSubscriptions();
  const { results, topRef, searching, open, search, current } = useBranches();
  const [filter, setFilter] = useState<FeedFilter>(EMPTY_FILTER);
  const [items, setItems] = useState<FeedItem[]>(initialPage?.items ?? []);
  const [nextCursor, setNextCursor] = useState<number | null>(initialPage ? initialPage.nextCursor : 0);
  const [topics, setTopics] = useState<TopicCount[]>(initialPage?.topics ?? []);
  const [sourceTypes, setSourceTypes] = useState<SourceType[]>(initialPage?.sourceTypes ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const request = useRef<AbortController | null>(null);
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
      const page = await fetchRankedPage(
        snapshot.current,
        nextCursor,
        pageSize,
        filter,
        day.current,
        controller.signal,
        friends.social,
        seenCounts(),
        level,
      );
      if (controller.signal.aborted) return;
      setItems((current) => appendPage(current, page));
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
  }, [nextCursor, pageSize, filter, level, friends.social]);

  const loadMoreRef = useRef(loadMore);
  useEffect(() => {
    loadMoreRef.current = loadMore;
  }, [loadMore]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!ready || searching || !sentinel || error || nextCursor === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMoreRef.current();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [error, nextCursor, visible.length, searching, ready]);

  useEffect(() => () => request.current?.abort(), []);

  const personalise = useCallback(async () => {
    request.current?.abort();
    setLoading(false);
    const controller = new AbortController();
    request.current = controller;
    snapshot.current = tasteStore.get();
    try {
      const page = await fetchRankedPage(
        snapshot.current,
        0,
        pageSize,
        filter,
        day.current,
        controller.signal,
        friends.social,
        seenCounts(),
        level,
      );
      if (controller.signal.aborted) return;
      // Playback or scrolling may have started while the first page was in flight.
      const feed = topRef.current?.closest(".mac-body");
      if (feed?.querySelector("video") || feed?.scrollTop) {
        setItems((current) => appendPage(current, page));
      } else {
        setItems(page.items);
      }
      setNextCursor(page.nextCursor);
      setTopics(page.topics);
      setSourceTypes(page.sourceTypes);
      setError(null);
    } catch (loadError) {
      if (!controller.signal.aborted)
        setError(loadError instanceof Error ? loadError.message : "Could not load the feed");
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [filter, pageSize, level, topRef, friends.social]);

  const personaliseRef = useRef(personalise);
  useEffect(() => {
    personaliseRef.current = personalise;
  }, [personalise]);

  useEffect(() => {
    // The server renders the local pilot instantly. Fetch the live catalog after paint.
    // Switching narration should never remove a playing card or reset a long scroll.
    const feed = topRef.current?.closest(".mac-body");
    if (ready && !feed?.querySelector("video") && !feed?.scrollTop) void personaliseRef.current();
  }, [level, ready, topRef]);

  const appliedFriends = useRef(0);
  useEffect(() => {
    if (!ready || friends.status !== "ready" || friends.loadedAt === appliedFriends.current) return;
    const first = appliedFriends.current === 0;
    appliedFriends.current = friends.loadedAt;
    const hasFriends =
      Object.keys(friends.social.items).length > 0 || Object.keys(friends.social.topics).length > 0;
    if (first && hasFriends) void personaliseRef.current();
  }, [friends, ready]);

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
    [filter, topRef],
  );

  const selectTopic = useCallback(
    (topic: string | null) => changeFilter({ ...filter, topic }),
    [changeFilter, filter],
  );

  const explore = useCallback((post: FeedItem) => open(post.title, post.id), [open]);
  const exhausted = nextCursor === null && !loading;
  const filtered = !sameFilter(filter, EMPTY_FILTER);

  return (
    <div className={searching ? "cite-layout is-searching" : "cite-layout"}>
      <div className="min-w-0">
        <div ref={topRef} />
        <SearchView search={search} current={current} />
        {results}
        <div hidden={searching}>
          <div className="feed-filters">
            <div
              role="tablist"
              aria-label="Post types"
              className="flex gap-1 overflow-x-auto border-b-2 border-black bg-plat px-3 pt-2 no-scrollbar"
            >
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
                    data-video={next.videoOnly || undefined}
                    className="mac-tab -mb-[2px]"
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <label className="topic-select mac-btn">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                aria-hidden
              >
                <path d="M3 7h3m6 0h9M3 17h9m6 0h3" />
                <circle cx="9" cy="7" r="3" />
                <circle cx="15" cy="17" r="3" />
              </svg>
              <span>Topics</span>
              <select
                aria-label="Filter topics"
                value={filter.topic || ""}
                onChange={(e) => {
                  const value = e.currentTarget.value;
                  if (value.startsWith("field:")) search(value.slice(6));
                  else if (value.startsWith("follow:")) open(value.slice(7), undefined, true);
                  else selectTopic(value || null);
                }}
              >
                <option value="">All topics</option>
                {follows.length > 0 && (
                  <optgroup label="Following">
                    {follows.map(({ topic }) => (
                      <option key={topic} value={"follow:" + topic}>
                        {topic}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Fields">
                  {fields.map((name) => (
                    <option key={name} value={"field:" + name}>
                      {name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Filter this feed">
                  {topics.map((t) => (
                    <option key={t.name} value={t.name}>
                      {topicLabel(t.name)}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
          </div>
          <div className="story-stack mac-dither flex flex-1 flex-col gap-6 bg-[#e9e9e9] px-3 py-5 sm:px-6">
            {filter.topic && (
              <div className="mac-card flex items-center justify-between gap-3 bg-mac-note px-3 py-2">
                <p className="text-[15px] font-semibold">Showing #{topicLabel(filter.topic)}</p>
                <button
                  type="button"
                  className="mac-btn !py-0.5 !text-[13px]"
                  onClick={() => selectTopic(null)}
                >
                  Clear
                </button>
              </div>
            )}

            {!filtered && <SavedQuestions />}
            {visible.map((item, index) => (
              <Fragment key={item.id}>
                <PostCard
                  item={item}
                  likedBy={friends.byItem.get(item.id)}
                  onTopic={selectTopic}
                  onExplore={explore}
                />
                {index === Math.min(2, visible.length - 1) && !filtered && !hasTaste(profile) && (
                  <TasteSetup topics={topics} onDone={() => void personalise()} />
                )}
              </Fragment>
            ))}

            <div ref={sentinelRef} aria-hidden="true" />

            {loading && (
              <div
                className="mac-card mx-auto flex w-full max-w-[280px] flex-col items-center gap-3 px-5 py-4"
                role="status"
              >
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
              <MoreSources
                key={JSON.stringify(filter)}
                active={!searching}
                existing={items}
                likes={friends.byItem}
                kind={
                  filter.videoOnly
                    ? "video"
                    : filter.sourceTypes[0] === "article" || filter.sourceTypes[0] === "newsletter"
                      ? filter.sourceTypes[0]
                      : filter.sourceTypes.length
                        ? "paper"
                        : "mixed"
                }
                query={
                  filter.topic
                    ? filter.videoOnly ||
                      filter.sourceTypes[0] === "article" ||
                      filter.sourceTypes[0] === "newsletter"
                      ? filter.topic
                      : topicLabel(filter.topic)
                    : ""
                }
                onTopic={selectTopic}
                onExplore={explore}
              />
            )}
          </div>
        </div>
      </div>
      {!searching && <Discovery posts={visible} active explore={explore} />}
    </div>
  );
}
