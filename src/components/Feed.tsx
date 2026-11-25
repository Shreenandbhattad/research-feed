"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { filterToSearchParams, sameFilter } from "@/lib/feed/filter";
import {
  EMPTY_FILTER,
  SOURCE_TYPE_LABELS,
  type FeedFilter,
  type FeedItem,
  type FeedPage,
  type SourceType,
} from "@/lib/feed/types";
import { useActiveIndex } from "@/hooks/useActiveIndex";
import { Slide } from "./Slide";
import { VolumeOffIcon } from "./icons";

type Props = {
  initialPage: FeedPage | null;
  initialError: string | null;
  pageSize: number;
};

/** Slides within this distance of the active one mount their video; the rest are empty shells. */
const RENDER_WINDOW = 2;
/** Start fetching the next page when this close to the end. */
const PREFETCH_THRESHOLD = 2;

function useMediaQuery(query: string, serverValue: boolean) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => serverValue);
}

type FilterOption = { label: string; filter: FeedFilter };

const VIDEO_FILTER: FeedFilter = { sourceTypes: [], videoOnly: true };

function filterOptions(sourceTypes: SourceType[]): FilterOption[] {
  const options: FilterOption[] = [
    { label: "All", filter: EMPTY_FILTER },
    { label: "Videos", filter: VIDEO_FILTER },
  ];
  if (sourceTypes.length > 1) {
    for (const type of sourceTypes) {
      options.push({ label: SOURCE_TYPE_LABELS[type], filter: { sourceTypes: [type], videoOnly: false } });
    }
  }
  return options;
}

async function fetchPage(
  cursor: number,
  limit: number,
  filter: FeedFilter,
  signal?: AbortSignal,
): Promise<FeedPage> {
  const params = filterToSearchParams(filter);
  params.set("cursor", String(cursor));
  params.set("limit", String(limit));
  const response = await fetch(`/api/feed?${params.toString()}`, { signal });
  const body = (await response.json().catch(() => null)) as (FeedPage & { error?: string }) | null;
  if (!response.ok || !body) {
    throw new Error(body?.error ?? `Feed request failed (${response.status})`);
  }
  return body;
}

export function Feed({ initialPage, initialError, pageSize }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { activeIndex, observe } = useActiveIndex(scrollerRef);

  const [items, setItems] = useState<FeedItem[]>(initialPage?.items ?? []);
  const [nextCursor, setNextCursor] = useState<number | null>(
    initialPage ? initialPage.nextCursor : 0,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [filter, setFilter] = useState<FeedFilter>(EMPTY_FILTER);
  const [sourceTypes, setSourceTypes] = useState<SourceType[]>(initialPage?.sourceTypes ?? []);
  const [muted, setMuted] = useState(true);
  const [captionsOn, setCaptionsOn] = useState(false);
  const isPortrait = useMediaQuery("(orientation: portrait)", true);
  const isTouch = useMediaQuery("(pointer: coarse)", true);
  // The rotate button turns sideways mode on for the orientation the screen is in
  // when it's pressed (stored here). Physically turning the phone resets it.
  const [sidewaysFor, setSidewaysFor] = useState<"portrait" | "landscape" | null>(null);
  const orientation = isPortrait ? "portrait" : "landscape";
  const [lastOrientation, setLastOrientation] = useState(orientation);
  if (lastOrientation !== orientation) {
    setLastOrientation(orientation);
    setSidewaysFor(null);
  }
  const sidewaysToggled = sidewaysFor === orientation;
  // A phone physically held sideways always gets the landscape layout.
  const physicalLandscape = !isPortrait && isTouch;
  const landscape = sidewaysToggled || physicalLandscape;
  // Sideways mode on a portrait screen: turn the whole feed 90° so it fills the
  // phone held sideways, while vertical swiping between videos keeps working.
  const rotated = sidewaysToggled && isPortrait;
  const activeIndexRef = useRef(activeIndex);
  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  // Keep the same video in view when the layout switches between portrait and sideways.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller) scroller.scrollTop = activeIndexRef.current * scroller.clientHeight;
  }, [landscape, rotated]);

  // Rotating the phone or resizing the window changes the slide height, which
  // would leave the scroller between two videos: snap back to the current one.
  useEffect(() => {
    let frame = 0;
    const resnap = () => {
      const index = activeIndexRef.current;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scroller = scrollerRef.current;
        if (scroller) scroller.scrollTop = index * scroller.clientHeight;
      });
    };
    window.addEventListener("resize", resnap);
    window.addEventListener("orientationchange", resnap);
    window.visualViewport?.addEventListener("resize", resnap);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resnap);
      window.removeEventListener("orientationchange", resnap);
      window.visualViewport?.removeEventListener("resize", resnap);
    };
  }, []);
  const [toast, setToast] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);

  const loadMore = useCallback(async () => {
    if (request.current || nextCursor === null) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(null);
    try {
      const page = await fetchPage(nextCursor, pageSize, filter, controller.signal);
      if (controller.signal.aborted) return;
      setItems((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...page.items.filter((item) => !seen.has(item.id))];
      });
      setNextCursor(page.nextCursor);
      setSourceTypes(page.sourceTypes);
    } catch (loadError) {
      if (controller.signal.aborted) return;
      setError(loadError instanceof Error ? loadError.message : "Could not load more items");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }, [nextCursor, pageSize, filter]);

  const changeFilter = useCallback(
    (next: FeedFilter) => {
      if (sameFilter(next, filter)) return;
      request.current?.abort();
      request.current = null;
      setFilter(next);
      setItems([]);
      setNextCursor(0);
      setError(null);
      setLoading(false);
      scrollerRef.current?.scrollTo({ top: 0 });
    },
    [filter],
  );

  useEffect(() => () => request.current?.abort(), []);

  // Load the first page client-side if the server render failed, and keep the
  // buffer topped up as the viewer approaches the end.
  useEffect(() => {
    if (error) return;
    if (items.length - activeIndex > PREFETCH_THRESHOLD || nextCursor === null) return;
    const timer = setTimeout(() => void loadMore(), 0);
    return () => clearTimeout(timer);
  }, [activeIndex, items.length, nextCursor, loadMore, error]);

  // Only one video may ever play: if any video other than the active slide's
  // starts (a stray tap, a late play() promise), stop it immediately.
  useEffect(() => {
    const onPlay = (event: Event) => {
      const video = event.target;
      if (!(video instanceof HTMLVideoElement)) return;
      if (video.getAttribute("aria-hidden") === "true") {
        video.muted = true; // blurred backdrop copy: always silent
        return;
      }
      if (video.dataset.active !== "true") {
        video.muted = true;
        video.pause();
      }
    };
    document.addEventListener("play", onPlay, true);
    return () => document.removeEventListener("play", onPlay, true);
  }, []);

  // Keyboard navigation for desktop.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const scroller = scrollerRef.current;
      if (!scroller || event.target instanceof HTMLInputElement) return;
      if (event.key === "ArrowDown" || event.key === "j") {
        event.preventDefault();
        scroller.scrollBy({ top: scroller.clientHeight, behavior: "smooth" });
      } else if (event.key === "ArrowUp" || event.key === "k") {
        event.preventDefault();
        scroller.scrollBy({ top: -scroller.clientHeight, behavior: "smooth" });
      } else if (event.key === "m") {
        setMuted((value) => !value);
      } else if (event.key === " ") {
        // Space pauses or resumes the current video, like tapping it.
        if (event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement) return;
        event.preventDefault();
        scroller
          .querySelector<HTMLButtonElement>(`section[data-index="${activeIndexRef.current}"] [data-tap-target]`)
          ?.click();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(timer);
  }, [toast]);

  const toggleMute = useCallback(() => setMuted((value) => !value), []);
  const toggleCaptions = useCallback(() => setCaptionsOn((value) => !value), []);
  const toggleLandscape = useCallback(
    () => setSidewaysFor((value) => (value === orientation ? null : orientation)),
    [orientation],
  );
  const autoplayBlocked = useCallback(() => setMuted(true), []);
  const notify = useCallback((message: string) => setToast(message), []);

  const options = useMemo(() => filterOptions(sourceTypes), [sourceTypes]);
  const filtered = !sameFilter(filter, EMPTY_FILTER);
  const activeHasVideo = items[activeIndex]?.explainer != null;
  const exhausted = nextCursor === null && !loading;
  const showEndCard = items.length > 0 && exhausted;
  const isEmpty = items.length === 0 && exhausted && !error;

  const restart = useCallback(() => {
    scrollerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const slides = useMemo(
    () =>
      items.map((item, index) => {
        const distance = Math.abs(index - activeIndex);
        return (
          <section
            key={item.id}
            ref={observe(index)}
            data-index={index}
            className="feed-slide relative w-full"
            aria-label={item.title}
            aria-roledescription="slide"
          >
            {distance <= RENDER_WINDOW ? (
              <Slide
                item={item}
                active={index === activeIndex}
                preload={distance === 1}
                muted={muted}
                captionsOn={captionsOn}
                landscape={landscape}
                onToggleMute={toggleMute}
                onToggleLandscape={physicalLandscape ? undefined : toggleLandscape}
                onToggleCaptions={toggleCaptions}
                onAutoplayBlocked={autoplayBlocked}
                onNotify={notify}
              />
            ) : null}
          </section>
        );
      }),
    [
      items,
      activeIndex,
      observe,
      muted,
      captionsOn,
      landscape,
      toggleMute,
      toggleLandscape,
      physicalLandscape,
      toggleCaptions,
      autoplayBlocked,
      notify,
    ],
  );

  return (
    <main
      className={
          `no-callout touch-manipulation select-none ${
            rotated
              ? "rotated-shell bg-black"
              : landscape
                ? "safe-x relative h-dvh w-full bg-black"
                : "relative mx-auto h-dvh w-full max-w-[calc(100dvh*9/16)] bg-black sm:border-x sm:border-white/10"
          }`
      }
      onContextMenu={(event) => event.preventDefault()}
      style={{ "--feed-h": rotated ? "100vw" : "100dvh" } as React.CSSProperties}
    >
      <header className="safe-top pointer-events-none absolute inset-x-0 top-0 z-40 bg-gradient-to-b from-black/70 to-transparent">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-[15px] font-extrabold tracking-tight">
            alpha<span className="text-accent">X</span>iv <span className="font-medium text-white/70">Scroll</span>
          </h1>
        </div>
        {!landscape && (
          <nav className="pointer-events-auto flex gap-2 overflow-x-auto px-4 pb-2" aria-label="Feed filters">
            {options.map((option) => {
              const selected = sameFilter(option.filter, filter);
              return (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => changeFilter(option.filter)}
                  aria-pressed={selected}
                  className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold backdrop-blur ${
                    selected ? "bg-white text-black" : "bg-black/45 text-white ring-1 ring-white/20"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </nav>
        )}
        {muted && activeHasVideo && !landscape && (
          <button
            type="button"
            onClick={toggleMute}
            className="pointer-events-auto mx-auto flex w-fit items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[12px] font-semibold backdrop-blur"
          >
            <VolumeOffIcon size={14} />
            Tap for sound
          </button>
        )}
      </header>

      <div ref={scrollerRef} className="feed-scroller" aria-live="polite">
        {slides}

        {loading && (
          <div ref={observe(items.length)} data-index={items.length} className="feed-slide grid place-items-center">
            <div className="flex flex-col items-center gap-3 text-sm text-white/70">
              <span className="size-9 animate-spin rounded-full border-2 border-white/25 border-t-white" />
              Loading the feed
            </div>
          </div>
        )}

        {error && !loading && (
          <div ref={observe(items.length)} data-index={items.length} className="feed-slide grid place-items-center px-8 text-center">
            <div className="flex max-w-sm flex-col items-center gap-3">
              <p className="text-base font-semibold">Could not load the feed</p>
              <p className="text-sm text-white/65">{error}</p>
              <button
                type="button"
                onClick={() => void loadMore()}
                className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {isEmpty && (
          <div ref={observe(items.length)} data-index={items.length} className="feed-slide grid place-items-center px-8 text-center">
            <div className="flex max-w-sm flex-col gap-2">
              <p className="text-base font-semibold">Nothing to show right now</p>
              <p className="text-sm text-white/65">
                {filtered
                  ? "No items match this filter right now. Try another filter."
                  : "None of the sources returned any items right now. Check back soon."}
              </p>
            </div>
          </div>
        )}

        {showEndCard && (
          <div ref={observe(items.length)} data-index={items.length} className="feed-slide grid place-items-center px-8 text-center">
            <div className="flex max-w-sm flex-col items-center gap-3">
              <p className="text-lg font-bold">You&apos;re all caught up</p>
              <p className="text-sm text-white/65">
                That&apos;s everything in your feed right now.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={restart}
                  className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black"
                >
                  Back to top
                </button>
                <a
                  href="https://www.alphaxiv.org/?sort=Hot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-white/30 px-5 py-2 text-sm font-semibold"
                >
                  Browse alphaXiv
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div
          role="status"
          className="absolute top-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-black shadow-lg"
        >
          {toast}
        </div>
      )}
    </main>
  );
}
