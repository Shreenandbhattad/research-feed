import type { FeedItem } from "@/lib/feed/types";

type Options = {
  sourceType?: FeedItem["sourceType"];
  video?: boolean;
  topics?: string[];
};

export function makeItem(id: string, options: Options = {}): FeedItem {
  return {
    id,
    sourceType: options.sourceType ?? "paper",
    sourceStatus: "unknown",
    title: `Title ${id}`,
    summary: "",
    authors: [],
    publisher: null,
    publishedAt: null,
    canonicalUrl: `https://example.com/${id}`,
    topics: options.topics ?? [],
    entities: [],
    thumbnailUrl: null,
    explainer: options.video ? { src: "https://example.com/v.mp4", poster: null, captions: null } : null,
    reel: null,
    storyIds: [],
    whyRecommended: null,
    origin: { provider: "test", label: "Test", rank: null },
    community: null,
  };
}
