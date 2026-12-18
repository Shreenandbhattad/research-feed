import "server-only";
import { pilotFor, pilots } from "../pilot";
import starter from "./reading-seed.json";
import { topTopics } from "./topics";
import type { FeedItem, FeedPage } from "./types";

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
  for (const row of await latest()) {
    if (!pilotFor("reading:" + row.id)) merged.set(row.id, row);
  }
  return asPosts([...merged.values()]);
}

// Shared question links work even when all external catalogs are offline.
export function seedPost(id: string) {
  return asPosts(starter.filter(row => "reading:" + row.id === id))[0];
}

// The first three unfiltered reels are also pinned by catalog.filtered.
// Home merges the ranked response from cursor zero, since personal rankings vary.
export function pilotPage(reels = false, start?: string): FeedPage | null {
  const posts = pilots.flatMap(p => seedPost(p.id) ?? []);
  const index = start ? posts.findIndex(item => item.id === start) : 0;
  if (index < 0 || posts.length !== pilots.length) return null;
  const items = posts.slice(index).map(item => ({ ...item, whyRecommended: "Editor’s pick" }));
  return {
    items, nextCursor: reels ? posts.length : 0, total: posts.length, scanned: posts.length,
    topics: topTopics(asPosts([...starter]), 16), sourceTypes: ["paper", "article", "newsletter"],
    source: null, providers: ["rss"],
  };
}

function asPosts(rows: typeof starter): FeedItem[] {
  return rows.sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
    .flatMap((row, rank): FeedItem[] => {
      if (!row || typeof row.id !== "string" || !row.title || !/^https:\/\//i.test(row.url)) return [];
      const pilot = pilotFor("reading:" + row.id);
      const media = pilot && "/premade/" + pilot.slug;
      return [{
        id: "reading:" + row.id, sourceType: row.kind === "newsletter" ? "newsletter" : "article",
        sourceStatus: row.kind === "newsletter" || row.publisher === "The Gradient" ? "unknown" : "reporting",
        title: row.title, summary: pilot?.start.answer ?? row.summary, publisher: row.publisher,
        authors: row.byline ? [{ name: row.byline, profileUrl: null, affiliation: null }] : [],
        canonicalUrl: row.url, publishedAt: row.published_at, topics: row.topics,
        thumbnailUrl: media ? media + "-art.webp" : null,
        explainer: media ? { src: media + ".mp4", poster: media + ".jpg", vertical: true, captions: null } : null,
        entities: [], storyIds: [], community: null,
        whyRecommended: null, origin: { provider: "rss", label: row.publisher, rank: rank + 1 },
      }];
    });
}
