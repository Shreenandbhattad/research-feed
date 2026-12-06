"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "../icons";

type Props = {
  src: string;
  poster: string | null;
  title: string;
  active: boolean;
};

function clock(seconds: number): string {
  if (!Number.isFinite(seconds)) return "0:00";
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function ListenStage({ src, poster, title, active }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);

  const play = useCallback(() => {
    const element = audio.current;
    if (!element) return;
    element.play().then(
      () => setBlocked(false),
      () => setBlocked(true),
    );
  }, []);

  useEffect(() => {
    const element = audio.current;
    if (!element) return;
    if (active) play();
    else element.pause();
  }, [active, play]);

  const toggle = () => {
    const element = audio.current;
    if (!element) return;
    if (element.paused) play();
    else element.pause();
  };

  const seek = (event: React.PointerEvent<HTMLDivElement>) => {
    const element = audio.current;
    if (!element || !(element.duration > 0)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    element.currentTime = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)) * element.duration;
  };

  const share = length > 0 ? time / length : 0;

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b1437]">
      {poster && (
        <div
          aria-hidden="true"
          className="absolute inset-0 scale-110 bg-cover bg-center opacity-35 blur-xl"
          style={{ backgroundImage: `url("${poster}")` }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/10 to-black/60" />
      <audio
        ref={audio}
        src={src}
        preload={active ? "auto" : "none"}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setLength(event.currentTarget.duration)}
        onEnded={() => setPlaying(false)}
      />
      <div className="relative flex h-full flex-col items-center justify-center gap-6 pr-20 pl-8 text-center text-white sm:px-20">
        <p className="text-[12px] font-bold tracking-[0.2em] text-white/70 uppercase">Audio explainer</p>
        <h2 className="max-w-[22rem] text-[22px] leading-snug font-bold text-balance">{title}</h2>
        <div aria-hidden="true" className="flex h-12 items-end gap-1">
          {Array.from({ length: 24 }, (_, index) => (
            <span
              key={index}
              className={`w-1.5 rounded-full bg-white/80 ${playing ? "listen-bar" : ""}`}
              style={{ height: `${18 + ((index * 37) % 30)}px`, animationDelay: `${(index % 8) * 90}ms` }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="grid size-16 place-items-center rounded-full bg-white text-black shadow-lg transition active:scale-95"
        >
          {playing ? <PauseIcon size={28} /> : <PlayIcon size={28} />}
        </button>
        {blocked && !playing && <p className="text-[13px] text-white/80">Tap play to listen</p>}
        <div className="w-full max-w-[22rem]">
          <div onPointerDown={seek} className="relative h-1.5 cursor-pointer rounded-full bg-white/25" role="presentation">
            <div className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${share * 100}%` }} />
          </div>
          <div className="mt-1.5 flex justify-between text-[12px] text-white/70 tabular-nums">
            <span>{clock(time)}</span>
            <span>{clock(length)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
