import { describe, expect, it } from "vitest";
import { applyFeedFilter, parseFeedFilter, sourceTypesIn } from "@/lib/feed/filter";
import type { FeedItem } from "@/lib/feed/types";

function item(id: string, sourceType: FeedItem["sourceType"], withVideo: boolean): FeedItem {
  return {
    id,
    sourceType,
    sourceStatus: "unknown",
    title: id,
    summary: "",
    authors: [],
    publisher: null,
    publishedAt: null,
    canonicalUrl: `https://example.com/${id}`,
    topics: [],
    entities: [],
    thumbnailUrl: null,
    explainer: withVideo ? { src: "https://example.com/v.mp4", poster: null, captions: null } : null,
    storyIds: [],
    whyRecommended: null,
    origin: { provider: "test", label: "Test", rank: null },
    community: null,
  };
}

const ITEMS = [item("a", "paper", true), item("b", "paper", false), item("c", "article", false)];

describe("parseFeedFilter", () => {
  it("defaults to everything", () => {
    expect(parseFeedFilter(new URLSearchParams())).toEqual({ sourceTypes: [], videoOnly: false });
  });

  it("reads source types and the video flag", () => {
    expect(parseFeedFilter(new URLSearchParams("type=paper,article&video=1"))).toEqual({
      sourceTypes: ["paper", "article"],
      videoOnly: true,
    });
    expect(parseFeedFilter(new URLSearchParams("video=0"))).toEqual({ sourceTypes: [], videoOnly: false });
  });

  it("removes repeated types", () => {
    expect(parseFeedFilter(new URLSearchParams("type=paper,paper"))?.sourceTypes).toEqual(["paper"]);
  });

  it("rejects unknown types and video values", () => {
    expect(parseFeedFilter(new URLSearchParams("type=podcast"))).toBeNull();
    expect(parseFeedFilter(new URLSearchParams("video=yes"))).toBeNull();
  });
});

describe("applyFeedFilter", () => {
  it("keeps every item when the filter is empty", () => {
    expect(applyFeedFilter(ITEMS, { sourceTypes: [], videoOnly: false })).toEqual(ITEMS);
  });

  it("filters by source type and by video", () => {
    const ids = (filter: Parameters<typeof applyFeedFilter>[1]) =>
      applyFeedFilter(ITEMS, filter).map((entry) => entry.id);
    expect(ids({ sourceTypes: ["article"], videoOnly: false })).toEqual(["c"]);
    expect(ids({ sourceTypes: [], videoOnly: true })).toEqual(["a"]);
    expect(ids({ sourceTypes: ["article"], videoOnly: true })).toEqual([]);
  });

  it("lists the source types present in order of first appearance", () => {
    expect(sourceTypesIn(ITEMS)).toEqual(["paper", "article"]);
  });
});
