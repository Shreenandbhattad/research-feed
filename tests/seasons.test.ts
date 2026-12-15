import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { SEASONS, edgeAfter, itemFor, tidyQuote } from "@/lib/seasons";
import {
  EMPTY_PROGRESS,
  currentIndex,
  dayKey,
  episodeStates,
  parseProgress,
  withDone,
  withEarly,
  withPick,
} from "@/lib/seasons/progress";

vi.mock("server-only", () => ({}));

const SLUGS = ["a", "b", "c"];

describe("season unlocks", () => {
  it("opens only the first episode at the start", () => {
    expect(episodeStates(SLUGS, EMPTY_PROGRESS, "2026-12-15")).toEqual(["open", "locked", "locked"]);
  });

  it("makes the next episode wait until the next day", () => {
    const progress = withDone(EMPTY_PROGRESS, "a", "2026-12-15");
    expect(episodeStates(SLUGS, progress, "2026-12-15")).toEqual(["done", "waiting", "locked"]);
    expect(episodeStates(SLUGS, progress, "2026-12-16")).toEqual(["done", "open", "locked"]);
  });

  it("lets a viewer unlock early", () => {
    const progress = withEarly(withDone(EMPTY_PROGRESS, "a", "2026-12-15"), "b");
    expect(episodeStates(SLUGS, progress, "2026-12-15")).toEqual(["done", "open", "locked"]);
  });

  it("keeps the first finish date and records picks", () => {
    const first = withDone(EMPTY_PROGRESS, "a", "2026-12-15");
    expect(withDone(first, "a", "2026-12-20").done.a).toBe("2026-12-15");
    expect(withPick(first, "a", 2).picks.a).toBe(2);
    expect(currentIndex(["done", "done", "done"])).toBe(3);
    expect(currentIndex(["done", "waiting", "locked"])).toBe(1);
  });

  it("formats local days and drops malformed stored progress", () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe("2026-01-05");
    const parsed = parseProgress({ s: { done: { a: "2026-12-15", b: "yesterday" }, picks: { a: 1, b: -1, c: "x" }, early: ["b", 4] }, t: 5 });
    expect(parsed).toEqual({ s: { done: { a: "2026-12-15" }, picks: { a: 1 }, early: ["b"] } });
    expect(parseProgress("nope")).toEqual({});
  });
});

describe("season data", () => {
  it("links every episode to the next and points at real sandbox items with all three formats", () => {
    for (const season of SEASONS) {
      expect(season.editor.name.length).toBeGreaterThan(0);
      expect(season.claims).toBeGreaterThan(0);
      season.episodes.forEach((episode, index) => {
        const item = itemFor(episode.slug);
        expect(item?.explainer?.audio).toBeTruthy();
        expect(item?.article).toBeTruthy();
        expect(episode.prediction.answer).toBeLessThan(episode.prediction.options.length);
        expect(episode.prediction.section).toBeTruthy();
        if (episode.figure) expect(existsSync(join(process.cwd(), "public", episode.figure.src))).toBe(true);
        const edge = edgeAfter(season, episode.slug);
        const following = season.episodes[index + 1];
        expect(edge?.to).toBe(following?.slug);
        if (edge) expect(edge.quote.replace(/\s+/g, "")).toContain(edge.label.replace(/\s+/g, ""));
        if (index > 0) expect(episode.recall?.from).toBe(season.episodes[index - 1]?.slug);
      });
    }
  });

  it("tidies the spacing the paper HTML leaves around punctuation", () => {
    expect(tidyQuote("than that of Kaplan et al. (2020) .")).toBe("than that of Kaplan et al. (2020).");
    expect(tidyQuote("decoder-only [ LSP+18 , RNSS18 ] models")).toBe("decoder-only [LSP+18, RNSS18] models");
  });
});
