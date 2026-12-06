"use client";

import { MODE_LABELS, setReelMode, type ReelMode } from "@/lib/client/reel-mode";

export function ModeToggle({ mode, modes, light = false }: { mode: ReelMode; modes: ReelMode[]; light?: boolean }) {
  if (modes.length < 2) return null;
  if (light) {
    return (
      <div role="tablist" aria-label="How to take in this explainer" className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-black/25 bg-white p-0.5">
        {modes.map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={option === mode}
            onClick={() => setReelMode(option)}
            className={`rounded-full px-2.5 py-px text-[12px] font-semibold transition-colors ${option === mode ? "bg-black text-white" : "text-black/70 hover:text-black"}`}
          >
            {MODE_LABELS[option]}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div
      role="tablist"
      aria-label="How to take in this explainer"
      className="pointer-events-auto flex items-center gap-0.5 rounded-full bg-black/55 p-1 shadow-lg ring-1 ring-white/15 backdrop-blur-md"
    >
      {modes.map((option) => (
        <button
          key={option}
          type="button"
          role="tab"
          aria-selected={option === mode}
          onClick={() => setReelMode(option)}
          className={`rounded-full px-3.5 py-1 text-[13px] font-semibold transition-colors ${
            option === mode ? "bg-white text-black" : "text-white/80 hover:text-white"
          }`}
        >
          {MODE_LABELS[option]}
        </button>
      ))}
    </div>
  );
}
