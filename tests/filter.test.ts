import { describe, expect, it } from "vitest";
import { applyFeedFilter, parseFeedFilter, sameFilter, sourceTypesIn } from "@/lib/feed/filter";
import { EMPTY_FILTER, type FeedItem } from "@/lib/feed/types";
import { makeItem } from "./make-item";

const ITEMS: FeedItem[] = [
  makeItem("a", { sourceType: "paper", video: true, topics: ["cs.LG"] }),
  makeItem("b", { sourceType: "paper", topics: ["cs.RO", "cs.LG"] }),
  makeItem("c", { sourceType: "article", topics: ["Policy"] }),
  { ...makeItem("d"), reel: { generator: "rules", scenes: [] } },
];

describe("parseFeedFilter", () => {
  it("defaults to everything", () => {
    expect(parseFeedFilter(new URLSearchParams())).toEqual(EMPTY_FILTER);
  });

  it("reads source types, the video flag and a topic", () => {
    expect(parseFeedFilter(new URLSearchParams("type=paper,article&video=1&topic=cs.LG"))).toEqual({
      sourceTypes: ["paper", "article"],
      videoOnly: true,
      generatedOnly: false,
      topic: "cs.LG",
    });
    expect(parseFeedFilter(new URLSearchParams("video=0&topic=%20"))).toEqual(EMPTY_FILTER);
  });

  it("reads the generated flag and rejects bad values", () => {
    expect(parseFeedFilter(new URLSearchParams("generated=1"))).toEqual({ ...EMPTY_FILTER, generatedOnly: true });
    expect(parseFeedFilter(new URLSearchParams("generated=2"))).toBeNull();
  });

  it("removes repeated types", () => {
    expect(parseFeedFilter(new URLSearchParams("type=paper,paper"))?.sourceTypes).toEqual(["paper"]);
  });

  it("rejects unknown types, bad video values and overlong topics", () => {
    expect(parseFeedFilter(new URLSearchParams("type=podcast"))).toBeNull();
    expect(parseFeedFilter(new URLSearchParams("video=yes"))).toBeNull();
    expect(parseFeedFilter(new URLSearchParams(`topic=${"x".repeat(101)}`))).toBeNull();
  });
});

describe("applyFeedFilter", () => {
  const ids = (filter: Parameters<typeof applyFeedFilter>[1]) =>
    applyFeedFilter(ITEMS, filter).map((entry) => entry.id);

  it("keeps every item when the filter is empty", () => {
    expect(applyFeedFilter(ITEMS, EMPTY_FILTER)).toEqual(ITEMS);
  });

  it("filters by source type, video and topic", () => {
    expect(ids({ ...EMPTY_FILTER, sourceTypes: ["article"] })).toEqual(["c"]);
    expect(ids({ ...EMPTY_FILTER, videoOnly: true })).toEqual(["a"]);
    expect(ids({ ...EMPTY_FILTER, generatedOnly: true })).toEqual(["d"]);
    expect(ids({ ...EMPTY_FILTER, sourceTypes: ["article"], videoOnly: true })).toEqual([]);
    expect(ids({ ...EMPTY_FILTER, videoOnly: true, generatedOnly: true })).toEqual([]);
    expect(ids({ ...EMPTY_FILTER, topic: "cs.LG" })).toEqual(["a", "b"]);
    expect(ids({ ...EMPTY_FILTER, topic: "cs.LG", videoOnly: true })).toEqual(["a"]);
  });

  it("lists the source types present in order of first appearance", () => {
    expect(sourceTypesIn(ITEMS)).toEqual(["paper", "article"]);
  });

  it("compares filters by value", () => {
    expect(sameFilter({ ...EMPTY_FILTER, topic: "x" }, { ...EMPTY_FILTER, topic: "x" })).toBe(true);
    expect(sameFilter({ ...EMPTY_FILTER, topic: "x" }, EMPTY_FILTER)).toBe(false);
  });
});
