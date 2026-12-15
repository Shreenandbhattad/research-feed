"use client";

import {
  EMPTY_PROGRESS,
  dayKey,
  parseProgress,
  withDone,
  withEarly,
  withPick,
  type SeasonProgress,
} from "../seasons/progress";
import { createLocalStore, useLocalStore } from "./local-store";

const store = createLocalStore<Record<string, SeasonProgress>>(
  "rf-seasons-v1",
  {},
  (raw) => {
    try {
      return parseProgress(raw ? JSON.parse(raw) : {});
    } catch {
      return {};
    }
  },
  (value) => JSON.stringify(value),
);

export function useSeasonProgress(season: string): SeasonProgress {
  return useLocalStore(store)[season] ?? EMPTY_PROGRESS;
}

function change(season: string, update: (progress: SeasonProgress) => SeasonProgress) {
  store.update((all) => ({ ...all, [season]: update(all[season] ?? EMPTY_PROGRESS) }));
}

export function today(): string {
  return dayKey(new Date());
}

export function pickAnswer(season: string, episode: string, pick: number) {
  change(season, (progress) => withPick(progress, episode, pick));
}

export function finishEpisode(season: string, episode: string) {
  change(season, (progress) => withDone(progress, episode, today()));
}

export function unlockEarly(season: string, episode: string) {
  change(season, (progress) => withEarly(progress, episode));
}
