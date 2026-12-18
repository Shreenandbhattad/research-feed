import "server-only";
import starter from "./reading-seed.json";
import type { FeedItem } from "./types";

async function latest(): Promise<typeof starter> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  try {
    const response = await fetch(url.replace(/\/$/, "") + "/rest/v1/reading_items?select=*&order=published_at.desc&limit=400", {
      headers: { apikey: key, Authorization: "Bearer " + key },
      cache: "no-store", signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error("reading_items " + response.status);
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) return [];
    return rows;
  } catch (error) {
    console.warn("[feed] Reading shelf unavailable", error);
    return [];
  }
}

export async function readingShelf(): Promise<FeedItem[]> {
  const merged = new Map(starter.map((row) => [row.id, row]));
  for (const row of await latest()) merged.set(row.id, row);
  return [...merged.values()].sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
    .flatMap((row, rank): FeedItem[] => {
      if (!row || typeof row.id !== "string" || !row.title || !/^https:\/\//i.test(row.url)) return [];
      return [{
        id: "reading:" + row.id, sourceType: row.kind === "newsletter" ? "newsletter" : "article",
        sourceStatus: row.kind === "newsletter" || row.publisher === "The Gradient" ? "unknown" : "reporting",
        title: row.title, summary: row.summary, publisher: row.publisher,
        authors: row.byline ? [{ name: row.byline, profileUrl: null, affiliation: null }] : [],
        canonicalUrl: row.url, publishedAt: row.published_at, topics: row.topics,
        thumbnailUrl: null, explainer: null, entities: [], storyIds: [], community: null,
        whyRecommended: null, origin: { provider: "rss", label: row.publisher, rank: rank + 1 },
      }];
    });
}
