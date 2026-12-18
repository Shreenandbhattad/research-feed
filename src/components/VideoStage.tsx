"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { VideoExplainer } from "@/lib/feed/types";
import { useSpeed } from "@/lib/client/speed";
import { primeVideosOnGesture } from "@/lib/media-unlock";
import { PlayIcon, RotateIcon, VolumeOffIcon, VolumeOnIcon } from "./icons";
import { SpeedControl } from "./SpeedControl";

type Props = {
  explainer: VideoExplainer;
  title: string;
  paperUrl: string;
  /** The slide is the one snapped into view: play it. */
  active: boolean;
  /** The slide is adjacent to the active one: start buffering. */
  preload: boolean;
  muted: boolean;
  captionsOn: boolean;
  /** Sideways mode: the video is centered and as large as the frame allows. */
  landscape: boolean;
  onToggleMute: () => void;
  /** Absent when the phone is physically sideways: no rotate button then. */
  onToggleLandscape?: () => void;
  /** Called when the browser refuses to autoplay with sound. */
  onAutoplayBlocked: () => void;
  onWatched?: (seconds: number, fraction: number) => void;
  showSpeed?: boolean;
};

/** How long a press must last before it counts as a hold (2x speed) rather than a tap. */
const HOLD_DELAY_MS = 280;
const FAST_RATE = 2;
const controlClass =
  "pointer-events-auto grid place-items-center rounded-full bg-black/55 ring-1 ring-white/15 backdrop-blur transition active:scale-90";
/** While the active video should be playing but isn't, try again this often. */
const RETRY_MS = 600;
/** Events that count as a user gesture for media playback on mobile browsers. */
const GESTURE_EVENTS = ["pointerup", "touchend", "click", "keydown"] as const;


const POSITIONS_KEY = "rf-video-positions";
const positions = new Map<string, number>();
let positionsLoaded = false;

function loadPositions() {
  if (positionsLoaded || typeof window === "undefined") return;
  positionsLoaded = true;
  try {
    const raw = JSON.parse(window.sessionStorage.getItem(POSITIONS_KEY) ?? "{}") as Record<string, unknown>;
    for (const [src, time] of Object.entries(raw)) if (typeof time === "number") positions.set(src, time);
  } catch {}
}

function rememberPosition(src: string, time: number, duration: number) {
  loadPositions();
  if (!(duration > 0) || time < 2 || time > duration - 2) positions.delete(src);
  else positions.set(src, time);
  try {
    window.sessionStorage.setItem(POSITIONS_KEY, JSON.stringify(Object.fromEntries([...positions].slice(-50))));
  } catch {}
}

function savedPosition(src: string): number | null {
  loadPositions();
  return positions.get(src) ?? null;
}

function setCaptionMode(video: HTMLVideoElement | null, mode: TextTrackMode) {
  const track = video?.querySelector("track")?.track ?? video?.textTracks[0];
  if (track) track.mode = mode;
}

/**
 * Presents a 16:9 explainer in a 9:16 viewport: a blurred, zoomed copy fills
 * the frame behind the centered player, so nothing is cropped. The background
 * copy only decodes while the slide is active.
 */
export function VideoStage({
  explainer,
  title,
  paperUrl,
  active,
  preload,
  muted,
  captionsOn,
  landscape,
  onToggleMute,
  onToggleLandscape,
  onAutoplayBlocked,
  onWatched,
  showSpeed = true,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [buffering, setBuffering] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const speed = useSpeed();
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holding = useRef(false);
  const userPaused = useRef(false);
  const activeRef = useRef(active);
  const mutedRef = useRef(muted);

  useEffect(() => {
    activeRef.current = active;
    mutedRef.current = muted;
  });

  /**
   * Starts playback of the active slide. Browsers allow muted autoplay; if sound
   * is on and the browser refuses, fall back to muted. If even muted playback is
   * refused (e.g. iOS Low Power Mode), show the play button.
   */
  const startPlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video || !activeRef.current || !video.paused || userPaused.current) return;
    // Some mobile browsers check the muted attribute, not just the property.
    video.defaultMuted = true;
    video.setAttribute("muted", "");
    video.muted = mutedRef.current;
    video.play().then(
      () => setPaused(false),
      (error: unknown) => {
        if (!(error instanceof DOMException)) return setPaused(true);
        // Interrupted by a load: the retry loop and the load events try again.
        if (error.name === "AbortError") return;
        if (error.name === "NotAllowedError" && !video.muted) {
          onAutoplayBlocked();
          video.muted = true;
          video.play().then(
            () => setPaused(false),
            () => setPaused(true),
          );
          return;
        }
        setPaused(true);
      },
    );
  }, [onAutoplayBlocked]);

  const resume = useCallback(() => {
    const video = videoRef.current;
    const saved = savedPosition(explainer.src);
    if (video && saved !== null && Math.abs(video.currentTime - saved) > 1) video.currentTime = saved;
  }, [explainer.src]);

  // Play when active, and remember where the viewer left off when scrolled away.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (active) {
      resume();
      startPlayback();
      return;
    }
    userPaused.current = false;
    rememberPosition(explainer.src, video.currentTime, video.duration);
    video.pause();
  }, [active, startPlayback, resume, explainer.src]);

  useEffect(() => {
    const video = videoRef.current;
    return () => {
      if (video) rememberPosition(explainer.src, video.currentTime, video.duration);
    };
  }, [explainer.src]);

  const onWatchedRef = useRef(onWatched);
  useEffect(() => {
    onWatchedRef.current = onWatched;
  });

  useEffect(() => {
    if (!active) return;
    const video = videoRef.current;
    const started = performance.now();
    let furthest = 0;
    let last = 0;
    let looped = false;
    const onTime = () => {
      const current = videoRef.current?.currentTime ?? 0;
      if (current < last - 1) looped = true;
      last = current;
      furthest = Math.max(furthest, current);
    };
    video?.addEventListener("timeupdate", onTime);
    return () => {
      video?.removeEventListener("timeupdate", onTime);
      const duration = video?.duration ?? 0;
      const fraction = looped ? 1 : duration > 0 ? furthest / duration : 0;
      onWatchedRef.current?.((performance.now() - started) / 1000, fraction);
    };
  }, [active]);

  // Keep trying while the active video should be playing but isn't: a play()
  // can be interrupted while the video loads, and some phones never fire the
  // load event that would otherwise retry it. Also resume when the tab returns.
  useEffect(() => {
    if (!active) return;
    const retry = () => {
      const video = videoRef.current;
      if (video?.paused && !userPaused.current && !document.hidden) startPlayback();
    };
    const timer = setInterval(retry, RETRY_MS);
    document.addEventListener("visibilitychange", retry);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [active, startPlayback]);

  // If the browser refused to autoplay (e.g. iPhone Low Power Mode or an in-app
  // browser), start on the next tap or key press anywhere. Touch *end* (not
  // start) is what browsers count as a gesture that may start media.
  useEffect(() => {
    if (!active || !paused) return;
    const start = (event: Event) => {
      // A tap on this video is handled by its own tap handler (which plays it).
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return;
      startPlayback();
    };
    GESTURE_EVENTS.forEach((name) => window.addEventListener(name, start, { capture: true, passive: true }));
    return () =>
      GESTURE_EVENTS.forEach((name) => window.removeEventListener(name, start, { capture: true }));
  }, [active, paused, startPlayback]);

  // Let every gesture also "unlock" the videos of nearby slides, so that
  // browsers that only allow playback after a tap still autoplay them later.
  useEffect(() => primeVideosOnGesture(GESTURE_EVENTS), []);

  useEffect(() => {
    const video = videoRef.current;
    // Only the active slide's video ever has sound.
    if (video) video.muted = active ? muted : true;
  }, [muted, active]);

  // Show or hide the captions track.
  useEffect(() => {
    setCaptionMode(videoRef.current, captionsOn && active ? "showing" : "hidden");
  }, [captionsOn, active]);

  useEffect(() => {
    if (!active) {
      if (progressRef.current) progressRef.current.style.transform = "scaleX(0)";
      return;
    }
    let frame = 0;
    const tick = () => {
      const video = videoRef.current;
      if (video && progressRef.current && video.duration > 0 && !video.paused) {
        progressRef.current.style.transform = `scaleX(${video.currentTime / video.duration})`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active]);

  useEffect(() => {
    const rate = hold ? FAST_RATE : speed;
    if (videoRef.current) videoRef.current.playbackRate = rate;
  }, [hold, speed, active]);

  const clearHold = useCallback(() => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    if (holding.current) setHold(false);
  }, []);

  // Press and hold anywhere on the video for 2x speed; release to go back to 1x.
  const handlePointerDown = useCallback(
    (event: React.PointerEvent) => {
      if (event.button !== 0) return;
      holding.current = false;
      if (holdTimer.current) clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => {
        const video = videoRef.current;
        if (!video || video.paused) return;
        holding.current = true;
        setHold(true);
      }, HOLD_DELAY_MS);
    },
    [],
  );

  useEffect(() => () => clearHold(), [clearHold]);

  const togglePause = useCallback(() => {
    const video = videoRef.current;
    // A tap on a slide that is still scrolling into view must not start a second video.
    if (!video || !activeRef.current) return;
    if (video.paused) {
      userPaused.current = false;
      video.play().then(
        () => setPaused(false),
        () => setPaused(true),
      );
    } else {
      userPaused.current = true;
      video.pause();
      setPaused(true);
    }
  }, []);

  // Reels-style: a tap on the video pauses it (showing the controls) or resumes it.
  const handleTap = useCallback(() => {
    // A hold just ended: it was a speed-up, not a tap.
    if (holding.current) {
      holding.current = false;
      return;
    }
    togglePause();
  }, [togglePause]);

  const seek = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video || !(video.duration > 0)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    video.currentTime = ratio * video.duration;
  }, []);

  const backdropImage = explainer.poster ? `url("${explainer.poster}")` : undefined;
  // Where the 16:9 frame sits: nudged up in portrait (room for the caption), centered sideways.
  const tall = explainer.vertical === true;
  const frameTop = landscape || tall ? "top-1/2" : "top-[30%]";
  const frameStyle = {
    width: landscape ? "min(100%, calc(var(--feed-h) * 16 / 9))" : "100%",
  };

  return (
    <div ref={rootRef} className="absolute inset-0 isolate overflow-hidden bg-neutral-950">
      {!tall && active && backdropImage && (
        <div
          aria-hidden="true"
          className="absolute inset-0 scale-[1.6] bg-cover bg-center opacity-60 blur-2xl [transform:translateZ(0)]"
          style={{ backgroundImage: backdropImage }}
        />
      )}
      {!tall && <div aria-hidden="true" className="absolute inset-0 bg-black/35" />}

      {/* Tap target covering the frame: tap toggles sound (or resumes if paused). */}
      <button
        type="button"
        data-tap-target
        onClick={handleTap}
        onPointerDown={handlePointerDown}
        onPointerUp={clearHold}
        onPointerCancel={clearHold}
        onPointerLeave={clearHold}
        onContextMenu={(event) => event.preventDefault()}
        style={{ WebkitTouchCallout: "none", WebkitUserSelect: "none", userSelect: "none" }}
        className="absolute inset-0 z-10 cursor-pointer"
        aria-label={paused ? `Play explainer for ${title}` : `Pause explainer for ${title}`}
      />

      {/* Centered 16:9 player, nudged up so the caption overlay doesn't cover it. */}
      <div
        className={
          tall
            ? "pointer-events-none absolute inset-0 z-0"
            : `pointer-events-none absolute inset-x-0 ${frameTop} z-0 -translate-y-1/2`
        }
      >
        <div
          className={
            tall
              ? "relative h-full w-full overflow-hidden"
              : "relative mx-auto aspect-video overflow-hidden shadow-2xl shadow-black/60 sm:rounded-lg"
          }
          style={tall ? undefined : frameStyle}
        >
          <video
            ref={videoRef}
            data-active={active ? "true" : undefined}
            className="h-full w-full bg-black object-contain"
            src={explainer.src}
            poster={explainer.poster ?? undefined}
            crossOrigin="anonymous"
            playsInline
            muted
            autoPlay={active}
            loop
            preload={active ? "auto" : preload ? "metadata" : "none"}
            disablePictureInPicture
            onWaiting={() => setBuffering(true)}
            onPlaying={() => {
              setBuffering(false);
              setPaused(false);
              setFailed(false);
            }}
            onLoadedMetadata={() => {
              if (activeRef.current) resume();
            }}
            onLoadedData={startPlayback}
            onCanPlay={() => {
              setBuffering(false);
              // Retry autoplay if an earlier play() was interrupted while loading.
              startPlayback();
            }}
            onError={() => setFailed(true)}
          >
            {explainer.captions && (
              <track kind="captions" src={explainer.captions} srcLang="en" label="English" />
            )}
          </video>
          {active && buffering && !failed && (
            <div className="absolute inset-0 grid place-items-center">
              <span className="size-9 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            </div>
          )}
          {failed && (
            <div className="pointer-events-auto absolute inset-0 z-20 grid place-items-center bg-black/80 p-4 text-center text-sm">
              <p>
                This explainer couldn&apos;t load.{" "}
                <a href={paperUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                  Watch it on alphaXiv
                </a>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Reels-style controls, shown only while paused: mute, play (large), rotate,
          centered on the video. Tap the video again (or play) to resume and hide them. */}
      {active && paused && !failed && (
        <div
          className={`pointer-events-none absolute left-1/2 ${frameTop} z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-6`}
        >
          <button
            type="button"
            onClick={onToggleMute}
            className={`${controlClass} size-12`}
            aria-label={muted ? "Unmute" : "Mute"}
            aria-pressed={!muted}
          >
            {muted ? <VolumeOffIcon size={22} /> : <VolumeOnIcon size={22} />}
          </button>
          <button type="button" onClick={togglePause} className={`${controlClass} size-16`} aria-label="Play">
            <PlayIcon size={30} />
          </button>
          {onToggleLandscape ? (
            <button
              type="button"
              onClick={onToggleLandscape}
              className={`${controlClass} size-12`}
              aria-label={landscape ? "Rotate back to portrait" : "Rotate to watch sideways"}
              aria-pressed={landscape}
            >
              <RotateIcon size={22} />
            </button>
          ) : (
            <span aria-hidden="true" className="size-12" />
          )}
        </div>
      )}

      {hold && (
        <div className="pointer-events-none absolute top-[72px] left-1/2 z-20 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm font-bold backdrop-blur">
          2x ▸▸
        </div>
      )}

      {active && !failed && showSpeed && (
        <div className="pointer-events-none absolute top-[72px] right-3 z-30">
          <SpeedControl />
        </div>
      )}

      {/* Subtle progress bar, also a seek target. */}
      <div
        className="safe-bottom absolute inset-x-0 bottom-0 z-30 cursor-pointer pt-3"
        onPointerDown={seek}
        role="presentation"
      >
        <div className="h-[3px] w-full bg-white/20">
          <div ref={progressRef} className="h-full origin-left bg-white/90" style={{ transform: "scaleX(0)" }} />
        </div>
      </div>
    </div>
  );
}
