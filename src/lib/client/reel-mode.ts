"use client";

import type { VideoExplainer } from "../feed/types";
import { createLocalStore, useLocalStore } from "./local-store";

export const MODES = ["watch", "listen", "read"] as const;
export type ReelMode = (typeof MODES)[number];

export const MODE_LABELS: Record<ReelMode, string> = { watch: "Watch", listen: "Listen", read: "Read" };

const store = createLocalStore<ReelMode>(
  "rf-reel-mode-v1",
  "watch",
  (raw) => ((MODES as readonly string[]).includes(raw ?? "") ? (raw as ReelMode) : "watch"),
  (value) => value,
);

export function useReelMode(): ReelMode {
  return useLocalStore(store);
}

export function setReelMode(mode: ReelMode) {
  store.set(mode);
}

export function modesFor(explainer: VideoExplainer | null): ReelMode[] {
  if (!explainer) return ["watch"];
  return MODES.filter(
    (mode) => mode === "watch" || (mode === "listen" && explainer.audio) || (mode === "read" && explainer.article),
  );
}

export function effectiveMode(mode: ReelMode, explainer: VideoExplainer | null): ReelMode {
  return modesFor(explainer).includes(mode) ? mode : "watch";
}
