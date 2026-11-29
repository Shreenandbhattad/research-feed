"use client";

import { useEffect, useRef, useState } from "react";
import { SPEEDS, setSpeed, speedLabel, useSpeed } from "@/lib/client/speed";

const IDLE_MS = 2500;

export function SpeedControl() {
  const speed = useSpeed();
  const [open, setOpen] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const index = SPEEDS.indexOf(speed);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), IDLE_MS);
    return () => clearTimeout(timer);
  }, [open, speed]);

  function pick(clientX: number) {
    const rect = track.current?.getBoundingClientRect();
    if (!rect) return;
    const slot = Math.floor(((clientX - rect.left) / rect.width) * SPEEDS.length);
    const next = SPEEDS[Math.min(SPEEDS.length - 1, Math.max(0, slot))];
    if (next !== undefined) setSpeed(next);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Playback speed ${speedLabel(speed)}. Change speed`}
        className="pointer-events-auto rounded-[7px] border-2 border-black bg-white px-2.5 py-0.5 text-[13px] font-bold text-black shadow-[2px_2px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
      >
        {speedLabel(speed)}
      </button>
    );
  }

  return (
    <div
      ref={track}
      role="radiogroup"
      aria-label="Playback speed"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pick(event.clientX);
      }}
      onPointerMove={(event) => {
        if (event.buttons) pick(event.clientX);
      }}
      className="pointer-events-auto relative grid w-[168px] touch-none grid-cols-3 rounded-[7px] border-2 border-black bg-white shadow-[2px_2px_0_#000] select-none"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-[2px] left-[2px] w-[calc(33.333%-1.33px)] rounded-[4px] border-2 border-black bg-mac-yellow transition-transform duration-150 ease-out"
        style={{ transform: `translateX(${index * 100}%)` }}
      />
      {SPEEDS.map((value) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={value === speed}
          onClick={() => setSpeed(value)}
          className="relative z-10 py-1 text-[13px] font-bold text-black"
        >
          {speedLabel(value)}
        </button>
      ))}
    </div>
  );
}
