import { SOURCE_TYPES, type FeedFilter, type FeedItem, type SourceType } from "./types";

const MAX_TOPIC_LENGTH = 100;

function isSourceType(value: string): value is SourceType {
  return (SOURCE_TYPES as readonly string[]).includes(value);
}

export function parseFeedFilter(params: URLSearchParams): FeedFilter | null {
  const sourceTypes: SourceType[] = [];
  for (const raw of (params.get("type") ?? "").split(",")) {
    const value = raw.trim();
    if (value === "") continue;
    if (!isSourceType(value)) return null;
    if (!sourceTypes.includes(value)) sourceTypes.push(value);
  }
  const video = params.get("video");
  if (video !== null && video !== "0" && video !== "1") return null;
  const generated = params.get("generated");
  if (generated !== null && generated !== "0" && generated !== "1") return null;
  const topic = (params.get("topic") ?? "").trim();
  if (topic.length > MAX_TOPIC_LENGTH) return null;
  return {
    sourceTypes,
    videoOnly: video === "1",
    generatedOnly: generated === "1",
    topic: topic === "" ? null : topic,
  };
}

export function filterToSearchParams(filter: FeedFilter): URLSearchParams {
  const params = new URLSearchParams();
  if (filter.sourceTypes.length > 0) params.set("type", filter.sourceTypes.join(","));
  if (filter.videoOnly) params.set("video", "1");
  if (filter.generatedOnly) params.set("generated", "1");
  if (filter.topic) params.set("topic", filter.topic);
  return params;
}

export function sameFilter(a: FeedFilter, b: FeedFilter): boolean {
  return (
    a.videoOnly === b.videoOnly &&
    a.generatedOnly === b.generatedOnly &&
    a.topic === b.topic &&
    a.sourceTypes.join(",") === b.sourceTypes.join(",")
  );
}

export function applyFeedFilter(items: FeedItem[], filter: FeedFilter): FeedItem[] {
  if (filter.sourceTypes.length === 0 && !filter.videoOnly && !filter.generatedOnly && filter.topic === null) {
    return items;
  }
  const types = new Set(filter.sourceTypes);
  return items.filter(
    (item) =>
      (types.size === 0 || types.has(item.sourceType)) &&
      (!filter.videoOnly || item.explainer !== null) &&
      (!filter.generatedOnly || item.reel !== null) &&
      (filter.topic === null || item.topics.includes(filter.topic)),
  );
}

export function sourceTypesIn(items: FeedItem[]): SourceType[] {
  const seen = new Set<SourceType>();
  for (const item of items) seen.add(item.sourceType);
  return [...seen];
}
