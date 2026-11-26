import type { FeedItem } from "./types";

export function interleave(buckets: FeedItem[][]): FeedItem[] {
  const merged: FeedItem[] = [];
  const longest = Math.max(0, ...buckets.map((bucket) => bucket.length));
  for (let index = 0; index < longest; index += 1) {
    for (const bucket of buckets) {
      const item = bucket[index];
      if (item) merged.push(item);
    }
  }
  return merged;
}

function urlKey(url: string): string {
  return url.toLowerCase().replace(/\/+$/, "");
}

export function dedupeItems(items: FeedItem[]): FeedItem[] {
  const ids = new Set<string>();
  const urls = new Set<string>();
  const unique: FeedItem[] = [];
  for (const item of items) {
    const key = urlKey(item.canonicalUrl);
    if (ids.has(item.id) || urls.has(key)) continue;
    ids.add(item.id);
    urls.add(key);
    unique.push(item);
  }
  return unique;
}
