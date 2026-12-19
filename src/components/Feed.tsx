"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useMore } from "@/lib/client/more";
import { fetchFeedPage } from "@/lib/client/api";
import { sidewaysStore, useSideways } from "@/lib/client/view-prefs";
import type { FeedFilter, FeedItem, FeedPage } from "@/lib/feed/types";
import { useActiveIndex } from "@/hooks/useActiveIndex";
import { Slide } from "./Slide";
import { BackIcon, RotateIcon, VolumeOffIcon } from "./icons";

type Props = {
  initialPage: FeedPage | null;
  initialError: string | null;
  pageSize: number;
  filter: FeedFilter;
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
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

export function Feed({ initialPage, initialError, pageSize, filter }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { activeIndex, observe } = useActiveIndex(scrollerRef);

  const [items, setItems] = useState<FeedItem[]>(initialPage?.items ?? []);
  const [nextCursor, setNextCursor] = useState<number | null>(initialPage ? initialPage.nextCursor : 0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [muted, setMuted] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(false);
  const isPortrait = useMediaQuery("(orientation: portrait)", true);
  const isTouch = useMediaQuery("(pointer: coarse)", true);
  // The rotate button turns sideways mode on and it stays on across tabs and visits.
  // Physically turning the phone resets it.
  const sidewaysToggled = useSideways();
  useEffect(() => {
    const reset = () => sidewaysStore.set(false);
    const orientation = window.screen?.orientation;
    orientation?.addEventListener("change", reset);
    window.addEventListener("orientationchange", reset);
    return () => {
      orientation?.removeEventListener("change", reset);
      window.removeEventListener("orientationchange", reset);
    };
  }, []);
  // A phone physically held sideways always gets the landscape layout.
  const physicalLandscape = !isPortrait && isTouch;
  const landscape = sidewaysToggled || physicalLandscape;
  // Sideways mode on a portrait screen: turn the whole feed 90° so it fills the
  // phone held sideways, while vertical swiping between videos keeps working.
  const rotated = sidewaysToggled && isPortrait;
  const activeId = items[activeIndex]?.id;
  useEffect(() => {
    if (!activeId) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("start") === activeId) return;
    url.searchParams.set("start", activeId);
    window.history.replaceState(window.history.state, "", url);
  }, [activeId]);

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

  const { load: extend, busy: extending, error: paused, done } = useMore("video", "", false);
  const canExtend = nextCursor === null && !filter.similarTo && !done;
  const loadMore = useCallback(async () => {
    if (canExtend) return extend(items, (rows) => setItems((prev) => [...prev, ...rows]));
    if (request.current || nextCursor === null) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(null);
    try {
      const page = await fetchFeedPage(nextCursor, pageSize, filter, controller.signal);
      if (controller.signal.aborted) return;
      setItems((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...page.items.filter((item) => !seen.has(item.id))];
      });
      setNextCursor(page.nextCursor);
    } catch (loadError) {
      if (controller.signal.aborted) return;
      setError(loadError instanceof Error ? loadError.message : "Could not load more videos");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }, [nextCursor, pageSize, filter, canExtend, extend, items]);

  useEffect(() => () => request.current?.abort(), []);

  // Load the first page client-side if the server render failed, and keep the
  // buffer topped up as the viewer approaches the end.
  useEffect(() => {
    if (error || paused || extending) return;
    if (items.length - activeIndex > PREFETCH_THRESHOLD || (nextCursor === null && !canExtend)) return;
    const timer = setTimeout(() => void loadMore(), 0);
    return () => clearTimeout(timer);
  }, [activeIndex, items.length, nextCursor, loadMore, error, paused, extending, canExtend]);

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
  const toggleLandscape = useCallback(() => sidewaysStore.set(!sidewaysStore.get()), []);
  const autoplayBlocked = useCallback(() => setMuted(true), []);
  const notify = useCallback((message: string) => setToast(message), []);

  const activeHasVideo = items[activeIndex]?.explainer != null;
  const branch = filter.similarTo ? (items.find((item) => item.id === filter.similarTo) ?? null) : null;
  const exhausted = nextCursor === null && !loading && !canExtend;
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
      className={`no-callout touch-manipulation text-white select-none ${
        rotated
          ? "rotated-shell bg-black"
          : landscape
            ? "safe-x relative h-dvh w-full bg-black"
            : "relative mx-auto h-dvh w-full max-w-[calc(100dvh*9/16)] bg-black"
      }`}
      onContextMenu={(event) => event.preventDefault()}
      style={{ "--feed-h": rotated ? "100vw" : "100dvh" } as React.CSSProperties}
    >
      {landscape ? (
        <>
          <Link
            href="/"
            aria-label="Back to the feed"
            className="absolute top-3 left-3 z-40 grid size-9 place-items-center border-2 border-black bg-white text-black shadow-[2px_2px_0_#000]"
          >
            <BackIcon size={18} />
          </Link>
          {!physicalLandscape && (
            <button
              type="button"
              onClick={toggleLandscape}
              aria-pressed
              aria-label="Restore window size"
              className="absolute top-3 left-14 z-40 grid size-9 place-items-center border-2 border-black bg-white shadow-[2px_2px_0_#000]"
            >
              <span aria-hidden="true" className="mac-box mac-box-zoom block" />
            </button>
          )}
          {filter.similarTo && (
            <Link
              href="/reels"
              className="absolute top-3 right-3 z-40 max-w-[50%] truncate border-2 border-black bg-white px-2 py-1 text-[13px] font-semibold text-black shadow-[2px_2px_0_#000]"
            >
              Similar reels · Back to all
            </Link>
          )}
        </>
      ) : (
        <header className="safe-top pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between px-3 text-white">
          <Link
            href="/"
            className="pointer-events-auto mt-3 grid size-9 place-items-center rounded-full bg-black/55"
            aria-label="Back to the feed"
          >
            <BackIcon size={20} />
          </Link>
          <h1 className="sr-only">{filter.similarTo ? "Similar reels" : "Reels"}</h1>
          {filter.similarTo && (
            <Link href="/reels" className="pointer-events-auto mt-3 rounded-full bg-black/60 px-3 py-2 text-sm">
              All reels
            </Link>
          )}
          <button
            type="button"
            onClick={toggleLandscape}
            aria-label="Rotate video"
            className="pointer-events-auto mt-3 grid size-9 place-items-center rounded-full bg-black/55"
          >
            <RotateIcon size={18} />
          </button>
        </header>
      )}
      {muted && activeHasVideo && !landscape && (
        <button
          type="button"
          onClick={toggleMute}
          className="safe-top absolute top-14 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1.5 border-2 border-black bg-white px-3 py-0.5 text-[13px] font-semibold text-black shadow-[2px_2px_0_#000]"
        >
          <VolumeOffIcon size={14} />
          Tap for sound
        </button>
      )}

      <div ref={scrollerRef} className="feed-scroller" aria-live="polite">
        {slides}

        {(loading || extending) && (
          <div
            ref={observe(items.length)}
            data-index={items.length}
            className="feed-slide grid place-items-center px-8"
          >
            <div
              className="mac-card flex w-full max-w-[260px] flex-col items-center gap-3 p-4 text-black"
              role="status"
            >
              <p className="text-[15px] font-semibold">Loading reels</p>
              <div className="mac-progress w-full" />
            </div>
          </div>
        )}

        {(error || paused) && !loading && !extending && (
          <div
            ref={observe(items.length)}
            data-index={items.length}
            className="feed-slide grid place-items-center px-8"
          >
            <div className="mac-card flex max-w-sm flex-col gap-3 p-4 text-black" role="alert">
              <p className="text-[17px] font-bold">{paused ? "Keep exploring" : "Could not load reels"}</p>
              <p className="text-[13px] text-mute">{error}</p>
              <button type="button" onClick={() => void loadMore()} className="mac-btn mac-btn-default w-fit">
                {paused ? "Load more reels" : "Try again"}
              </button>
            </div>
          </div>
        )}

        {isEmpty && (
          <div
            ref={observe(items.length)}
            data-index={items.length}
            className="feed-slide grid place-items-center px-8"
          >
            <div className="mac-card flex max-w-sm flex-col gap-2 p-4 text-black">
              <p className="text-[17px] font-bold">No reels right now</p>
              <p className="text-[13px] text-mute">
                {filter.similarTo
                  ? "We could not find reels like that one yet."
                  : "None of the sources have a video explainer right now. Check back soon."}
              </p>
              <Link href="/" className="mac-btn w-fit">
                Back to the feed
              </Link>
            </div>
          </div>
        )}

        {showEndCard && (
          <div
            ref={observe(items.length)}
            data-index={items.length}
            className="feed-slide grid place-items-center px-8"
          >
            <div className="mac-card flex max-w-sm flex-col items-center gap-3 p-5 text-center text-black">
              <span className="mac-rainbow-v block h-6 w-7 border-2 border-black" aria-hidden="true" />
              <p className="text-[17px] font-bold">You are all caught up</p>
              <p className="text-[13px] text-mute">
                {filter.similarTo
                  ? `That is every reel we found like ${branch?.title ?? "that one"}.`
                  : "That is every reel we have right now."}
              </p>
              <div className="flex gap-3">
                <button type="button" onClick={restart} className="mac-btn">
                  Watch again
                </button>
                <Link href={filter.similarTo ? "/reels" : "/"} className="mac-btn">
                  {filter.similarTo ? "All reels" : "Back to the feed"}
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div
          role="status"
          className="absolute top-20 left-1/2 z-50 -translate-x-1/2 border-2 border-black bg-mac-note px-3 py-1 text-[14px] font-semibold text-black shadow-[3px_3px_0_#000]"
        >
          {toast}
        </div>
      )}
    </main>
  );
}
