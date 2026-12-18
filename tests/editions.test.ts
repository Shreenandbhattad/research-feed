import { expect, it } from "vitest";
import { levels } from "@/lib/depth";
import { parseEditions, videoFor } from "@/lib/editions";
import { toStudioItem } from "@/lib/studio/reels";
import { feedItemSchema } from "@/lib/feed/schema";
import { questionPath, stepLevel, steps, storyFor, withLevel } from "@/lib/pilot";
import { discover } from "@/lib/reco/discover";
import { buildIndex } from "@/lib/reco/index-build";
import { GET } from "@/app/api/discover/route";

function cut(level: string) {
  const question = { question: level + " question?", answer: "A mechanism", ref: 2 };
  return {
    src: "https://example.org/" + level + ".mp4",
    poster: "https://example.org/" + level + ".jpg",
    seconds: 48.4,
    hook: level + " hook?",
    summary: "takeaway",
    evidence: "evidence",
    limit: "uncertainty",
    lines: Array.from({ length: 8 }, (_, i) => level + i),
    call: { ...question, choices: ["A", "B"], correct: 1 },
    branches: [question, { ...question, question: "How?" }],
  };
}
const editions = { quick: cut("quick"), standard: cut("standard"), deep: cut("deep") };
const item = toStudioItem(
  {
    id: "68a4aad4-7e30-4206-ac72-2ee2b897b600",
    source_url: "https://example.org/abc",
    video_url: editions.standard.src,
    poster_url: editions.standard.poster,
    paper: { editions, title: "Climate policy", topics: ["Climate"], authors: ["Researcher"] },
  },
  0,
)!;

it("carries generated cuts through saves and keeps a distinct share path and evidence per level", () => {
  const saved = feedItemSchema.parse(item);
  const story = storyFor(saved)!;
  expect(new Set(steps(story).map((q) => questionPath(story, q))).size).toBe(12);
  for (const level of levels) {
    expect(videoFor(saved, level)?.src).toBe(editions[level].src);
    const pilot = withLevel(story, level);
    expect(pilot.call.evidence).toBe(level + "2");
    for (const q of [pilot.call, pilot.start, ...pilot.branches]) expect(stepLevel(q.key)).toBe(level);
  }
});

it("rejects unsafe media and broken answers without losing the original reel", () => {
  for (const quick of [
    { ...editions.quick, src: "invalid" },
    { ...editions.quick, poster: "https://other.org/art" },
    { ...editions.quick, call: { ...editions.quick.call, correct: 2 } },
    { ...editions.quick, call: { ...editions.quick.call, ref: 8 } },
  ]) {
    expect(parseEditions({ ...editions, quick }, editions.standard.src)).toBeUndefined();
  }
  expect(feedItemSchema.safeParse({ ...item, canonicalUrl: "data:text/html,foo" }).success).toBe(false);
  expect(videoFor({ ...item, editions: undefined }, "quick")?.src).toBe(editions.standard.src);
});

it("keeps the source out of related results and requires more than a shared reporter", () => {
  const other = { ...item, id: "unrelated", title: "Medieval poetry", topics: ["History"] };
  const article = {
    ...item,
    id: "article",
    title: "Climate policy and emissions",
    publisher: "Journal",
    sourceType: "article" as const,
    explainer: null,
  };
  const index = buildIndex([item, other, article]);
  expect(discover(index, "", item.id, "standard").map((x) => x.id)).toEqual(["article"]);
  expect(discover(index, "Journal", "", "quick").map((x) => x.id)).toEqual(["article"]);
});

it("bounds the discovery API before loading the catalog", async () => {
  for (const input of ["q=x", "q=space&from=id", "q=space&cursor=-1", "from=x&cursor=301", "q=space&level=invalid"])
    expect((await GET(new Request("https://example.org/api/discover?" + input))).status).toBe(400);
});
