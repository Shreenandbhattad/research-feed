export type SeasonProgress = {
  done: Record<string, string>;
  picks: Record<string, number>;
  early: string[];
};

export type EpisodeState = "done" | "open" | "waiting" | "locked";

export const EMPTY_PROGRESS: SeasonProgress = { done: {}, picks: {}, early: [] };

export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function episodeStates(slugs: string[], progress: SeasonProgress, today: string): EpisodeState[] {
  return slugs.map((slug, index) => {
    if (progress.done[slug]) return "done";
    if (index === 0) return "open";
    const previous = progress.done[slugs[index - 1] ?? ""];
    if (!previous) return "locked";
    if (previous < today || progress.early.includes(slug)) return "open";
    return "waiting";
  });
}

export function currentIndex(states: EpisodeState[]): number {
  const index = states.findIndex((state) => state !== "done");
  return index < 0 ? states.length : index;
}

export function parseProgress(raw: unknown): Record<string, SeasonProgress> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, SeasonProgress> = {};
  for (const [season, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== "object") continue;
    const entry = value as Partial<SeasonProgress>;
    const done = Object.fromEntries(
      Object.entries(entry.done ?? {}).filter(([, day]) => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)),
    );
    const picks = Object.fromEntries(
      Object.entries(entry.picks ?? {}).filter(([, pick]) => Number.isInteger(pick) && (pick as number) >= 0),
    ) as Record<string, number>;
    const early = Array.isArray(entry.early) ? entry.early.filter((slug): slug is string => typeof slug === "string") : [];
    out[season] = { done, picks, early };
  }
  return out;
}

export function withPick(progress: SeasonProgress, episode: string, pick: number): SeasonProgress {
  return { ...progress, picks: { ...progress.picks, [episode]: pick } };
}

export function withDone(progress: SeasonProgress, episode: string, today: string): SeasonProgress {
  if (progress.done[episode]) return progress;
  return { ...progress, done: { ...progress.done, [episode]: today } };
}

export function withEarly(progress: SeasonProgress, episode: string): SeasonProgress {
  if (progress.early.includes(episode)) return progress;
  return { ...progress, early: [...progress.early, episode] };
}
