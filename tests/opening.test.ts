import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { EMPTY_FILTER, VIDEO_FILTER } from "@/lib/feed/types";
import { EMPTY_PROFILE } from "@/lib/reco/profile";
import { featureFor, openingPicks, productionList } from "@/lib/feed/opening";

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("OPENALEX_FIELDS", "none");
  vi.stubEnv("FEED_SOURCE", "feed-api");
  vi.stubEnv("FEED_MAX_PAGES", "1");
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ papers: [] }))));
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("opens with the launch articles and keeps pages stable when no remote sources answer", async () => {
  const { getRankedPage } = await import("@/lib/feed/catalog");
  const page = (start: number, limit: number) => getRankedPage(EMPTY_PROFILE, start, limit, EMPTY_FILTER, 5, 0);
  const first = await page(0, 6);
  const second = await page(6, 6);
  expect(featureFor(first.items[0]!.id)?.topic).toBe("Space");
  const both = [...first.items, ...second.items];
  expect(both).toEqual((await page(0, 12)).items);
  expect(new Set(both.map(item => item.id)).size).toBe(12);
  expect(both.filter(item => item.whyRecommended === "Editor’s pick")).toHaveLength(6);
  const reels = (await getRankedPage(EMPTY_PROFILE, 0, 6, VIDEO_FILTER, 5, 0)).items;
  expect(reels.slice(0, 3).map(item => item.id)).toEqual(first.items.slice(0, 3).map(item => item.id));
  expect(reels.slice(3).map(item => featureFor(item.id)?.topic)).toEqual(["Archaeology", "Education", "History"]);
  const returning = await getRankedPage({ ...EMPTY_PROFILE, mass: 2 }, 0, 6, EMPTY_FILTER, 5, 0);
  expect(returning.items.some(item => item.whyRecommended === "Editor’s pick")).toBe(false);
});

it("leaves approved videos out of production and rotates publishers after launch", async () => {
  const { readingShelf } = await import("@/lib/feed/reading");
  const posts = await readingShelf();
  const first = openingPicks(posts).find(item => !item.explainer)!;
  first.explainer = { src: "https://example.org/video.mp4", poster: null, captions: null };
  const queue = productionList(posts);
  expect(queue).not.toContain(first);
  expect(featureFor(queue[0]!.id)?.topic).toBe("Wildlife");
  expect(queue.every(item => !item.explainer)).toBe(true);
  expect(new Set(queue.slice(2, 6).map(item => item.publisher)).size).toBe(4);
});

it("rotates illustrated reads without changing shared film links", async () => {
  const { readingShelf } = await import("@/lib/feed/reading");
  const stories = await readingShelf();
  const today = openingPicks(stories, 2);
  const tomorrow = openingPicks(stories, 3);
  expect(today.slice(0, 3)).toEqual(tomorrow.slice(0, 3));
  expect(today.slice(3)).not.toEqual(tomorrow.slice(3));
  const subjects = new Set(Array.from({length:9}, (_,day) =>
    openingPicks(stories,day).slice(3).map(item=>featureFor(item.id)?.topic)
  ).flat());
  expect(subjects.size).toBe(10);
  for (const story of openingPicks(stories)) {
    expect(featureFor(story.id)?.intro ?? story.summary).toBeTruthy();
  }
});
