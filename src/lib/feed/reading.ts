import "server-only";
import { pilotFor, pilots } from "../pilot";
import original from "./reading-seed.json";
import domains from "./domain-seed.json";
import spin from "./spin.json";
import { shortFilms } from "./opening";
import { topTopics } from "./topics";
import type { FeedItem, FeedPage, SourceStatus } from "./types";

const starter = [...original, ...domains];

async function readRows(params: URLSearchParams): Promise<typeof starter> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  const response = await fetch(url.replace(/\/$/, "") + "/rest/v1/reading_items?" + params, {
    headers: { apikey: key, Authorization: "Bearer " + key },
    cache: "no-store", signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) throw new Error("reading_items " + response.status);
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) throw new Error("Invalid reading shelf");
  return rows;
}

export async function archive(offset: number, kind: "article" | "newsletter" | "all", topic: string) {
  const limit = 64;
  const params = new URLSearchParams({ select:"*", order:"published_at.desc,id.asc", offset:String(offset), limit:String(limit) });
  if (kind !== "all") params.set("kind", "eq." + kind);
  if (topic) params.set("topics", "cs.{" + JSON.stringify(topic) + "}");
  const rows = await readRows(params);
  return {items: asPosts(rows), next: rows.length === limit ? String(offset + limit) : null};
}

async function latest(): Promise<typeof starter> {
  try {
    return await readRows(new URLSearchParams({select:"*", order:"published_at.desc,id.asc", limit:"800"}));
  } catch (error) {
    console.warn("[feed] Reading shelf unavailable", error);
    return [];
  }
}

export async function readingShelf(): Promise<FeedItem[]> {
  const merged = new Map(starter.map((row) => [row.id, row]));
  const counts = new Map<string, number>();
  for (const row of await latest()) {
    if (!row || typeof row.url !== "string" || !Array.isArray(row.topics) || typeof row.summary !== "string") continue;
    const count = counts.get(row.publisher) ?? 0;
    if (count >= 32 || merged.has(row.id) || row.topics.some(t=>typeof t!=="string")) continue;
    counts.set(row.publisher, count + 1);
    merged.set(row.id, row);
  }
  return asPosts([...merged.values()]);
}

// Shared question links work even when all external catalogs are offline.
export function seedPost(id: string) {
  return asPosts(starter.filter(row => "reading:" + row.id === id))[0];
}

// These local films are also pinned in this order by catalog.filtered.
// Home merges the ranked response from cursor zero, since personal rankings vary.
export function pilotPage(reels = false, start?: string): FeedPage | null {
  const ids = pilots.map(p => p.id);
  if (reels) ids.push(...shortFilms.keys());
  const posts = ids.flatMap(id => seedPost(id) ?? []);
  const index = start ? posts.findIndex(item => item.id === start) : 0;
  if (index < 0 || posts.length !== ids.length) return null;
  const items = posts.slice(index).map(item => ({ ...item, whyRecommended: "Editor’s pick" }));
  return {
    items, nextCursor: reels ? posts.length : 0, total: posts.length, scanned: posts.length,
    topics: topTopics(asPosts([...starter]), 16), sourceTypes: ["paper", "article", "newsletter"],
    source: null, providers: ["rss"],
  };
}

const essays = new Set([
  "The Gradient", "Marginal Revolution", "Aeon", "Psyche", "Public Books", "The Conversation",
  "LSE South Asia", "Africa at LSE", "LSE British Politics", "LSE Business Review", "Language Log",
  "The Public Domain Review", "The Society Pages", "Liberty Street Economics", "Behavioral Scientist",
]);

function publicationStatus(row: (typeof starter)[number]): SourceStatus {
  if (/^(?:opinion|op-ed|editorial)\b/i.test(row.title)) return "opinion";
  if (row.publisher === "NASA" || row.publisher === "Pew Research Center") return "primary-statement";
  if (row.kind === "newsletter" || essays.has(row.publisher)) return "unknown";
  return "reporting";
}

function asPosts(rows: typeof starter): FeedItem[] {
  return rows.sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
    .flatMap((row, rank): FeedItem[] => {
      if (!row || typeof row.id !== "string" || !row.title || !/^https:\/\//i.test(row.url)) return [];
      const pilot = pilotFor("reading:" + row.id);
      const slug = pilot?.slug ?? shortFilms.get("reading:" + row.id);
      const media = slug && "/premade/" + slug;
      return [{
        id: "reading:" + row.id, sourceType: row.kind === "newsletter" ? "newsletter" : "article",
        sourceStatus: publicationStatus(row),
        title: row.title, summary: pilot?.start.answer ?? row.summary, publisher: row.publisher,
        authors: row.byline ? [{ name: row.byline, profileUrl: null, affiliation: null }] : [],
        canonicalUrl: row.url, publishedAt: row.published_at, topics: row.topics.filter(t=>t && t.toLowerCase()!=="uncategorized"),
        details: pilot?.slug === "spin" ? spin.details : undefined,
        thumbnailUrl: media ? media + (pilot ? "-art.webp" : ".jpg") : null,
        explainer: media ? { src: media + ".mp4", poster: media + ".jpg", credits: pilot?.slug==="spin" ? spin.credits : undefined, vertical: true, captions: null } : null,
        entities: [], storyIds: [], community: null,
        whyRecommended: null, origin: { provider: "rss", label: row.publisher, rank: rank + 1 },
      }];
    });
}
