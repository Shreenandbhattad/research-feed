"use client";

import { useEffect, useState } from "react";
import { MODE_LABELS, setReelMode, type ReelMode } from "@/lib/client/reel-mode";

const IDLE_MS = 2500;

export function ModeToggle({ mode, modes }: { mode: ReelMode; modes: ReelMode[] }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), IDLE_MS);
    return () => clearTimeout(timer);
  }, [open, mode]);

  if (modes.length < 2) return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Showing ${MODE_LABELS[mode]}. Change how to take in this explainer`}
        className="pointer-events-auto rounded-[7px] border-2 border-black bg-white px-2.5 py-0.5 text-[13px] font-bold text-black shadow-[2px_2px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
      >
        {MODE_LABELS[mode]}
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="How to take in this explainer"
      className="pointer-events-auto flex overflow-hidden rounded-[7px] border-2 border-black bg-white shadow-[2px_2px_0_#000]"
    >
      {modes.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={option === mode}
          onClick={() => {
            setReelMode(option);
            setOpen(false);
          }}
          className={`px-2.5 py-0.5 text-[13px] font-bold ${option === mode ? "bg-black text-white" : "text-black hover:bg-[#eee]"}`}
        >
          {MODE_LABELS[option]}
        </button>
      ))}
    </div>
  );
}
