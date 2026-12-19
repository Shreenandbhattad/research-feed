"use client";

import { useRef, useEffect, useState, type RefObject } from "react";
import { PlayIcon, VolumeOffIcon, VolumeOnIcon } from "./icons";

type Media = RefObject<HTMLVideoElement | null>;

// The browser advances the track between React renders. Paused seeks, source
// changes and keyboard adjustments all use the same media clock.
export function SeekTrack({ media }: { media: Media }) {
  const track = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const video = media.current,
      range = track.current;
    if (!video || !range) return;
    const sync = () => {
      const ready = Number.isFinite(video.duration) && video.duration > 0;
      range.disabled = !ready;
      range.max = ready ? String(video.duration) : "1";
      range.value = ready ? String(video.currentTime) : "0";
      range.style.setProperty("--elapsed", ready ? (video.currentTime / video.duration) * 100 + "%" : "0%");
    };
    const events = ["timeupdate", "durationchange", "seeked", "emptied"];
    const seek = () => {
      video.currentTime = range.valueAsNumber;
    };
    range.addEventListener("input", seek);
    sync();
    events.forEach((e) => video.addEventListener(e, sync));
    return () => {
      range.removeEventListener("input", seek);
      events.forEach((e) => video.removeEventListener(e, sync));
    };
  }, [media]);
  return (
    <input
      ref={track}
      type="range"
      aria-label="Seek video"
      className="movie-seek"
      step="0.1"
      min="0"
      defaultValue="0"
    />
  );
}

type Props = {
  src: string;
  poster?: string | null;
  captions?: string | null;
  title: string;
  autoPlay?: boolean;
  className: string;
  onEnded?: () => void;
};
export function Movie({ src, poster, captions, title, autoPlay = false, className, onEnded }: Props) {
  const media = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cc, setCC] = useState(true);
  useEffect(() => {
    const t = media.current?.textTracks[0];
    if (t) t.mode = cc ? "showing" : "hidden";
  }, [cc]);
  const [error, setError] = useState(false);
  useEffect(() => {
    const video = media.current;
    if (!video) return;
    if (autoPlay) {
      const scroll = video.closest(".mac-body");
      if (scroll) {
        const delta = video.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
        if (delta + video.clientHeight + 80 > scroll.clientHeight || delta < 0) scroll.scrollTop += delta - 6;
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) video.pause();
    });
    observer.observe(video);
    return () => observer.disconnect();
  }, [autoPlay]);
  function toggle() {
    const video = media.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => setPlaying(false));
    else video.pause();
  }
  return (
    <div className="bg-black text-white">
      <video
        ref={media}
        aria-label={title}
        onClick={toggle}
        autoPlay={autoPlay}
        muted={muted}
        playsInline
        preload={autoPlay ? "auto" : "none"}
        crossOrigin="anonymous"
        className={className}
        src={src}
        poster={poster ?? undefined}
        onError={() => setError(true)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={onEnded}
      >
        {captions && <track kind="captions" srcLang="en" label="English" src={captions} default />}
      </video>
      {error ? (
        <button
          className="p-2 text-sm"
          onClick={() => {
            setError(false);
            media.current?.load();
            toggle();
          }}
        >
          Retry video
        </button>
      ) : (
        <div className="flex h-10 items-center gap-2 px-2 text-sm">
          <button
            type="button"
            className="grid size-8 place-items-center"
            aria-label={playing ? "Pause video" : "Play video"}
            onClick={toggle}
          >
            {playing ? "Ⅱ" : <PlayIcon size={16} />}
          </button>
          <SeekTrack media={media} />
          {captions && (
            <button
              type="button"
              aria-label="Captions"
              aria-pressed={cc}
              className={cc ? "underline" : ""}
              onClick={() => {
                setCC(!cc);
              }}
            >
              CC
            </button>
          )}
          <button
            type="button"
            className="grid size-8 place-items-center"
            aria-label={muted ? "Unmute video" : "Mute video"}
            onClick={() => setMuted(!muted)}
          >
            {muted ? <VolumeOffIcon size={17} /> : <VolumeOnIcon size={17} />}
          </button>
          <button
            type="button"
            className="grid size-8 place-items-center text-xl"
            aria-label="Full screen"
            onClick={async () => {
              const video = media.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
              if (!video) return;
              if (document.fullscreenElement) {
                await document.exitFullscreen();
                return;
              }
              try {
                await video.parentElement!.requestFullscreen();
              } catch {
                video.webkitEnterFullscreen?.();
              }
            }}
          >
            ⛶
          </button>
        </div>
      )}
    </div>
  );
}
