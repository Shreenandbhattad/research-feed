import "server-only";
import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { unstable_cache } from "next/cache";
import { TtlCache } from "../alphaxiv/cache";
import { loadAlphaxivCatalog } from "../alphaxiv/feed";
import { getConfig, type AppConfig } from "../config";
import { loadOpenAlexBuckets } from "../openalex/source";
import { toStudioItems } from "../studio/reels";
import { similarDocs } from "../reco/similar";
import { buildIndex, type Index } from "../reco/index-build";
import type { Social } from "../reco/social";
import type { Profile } from "../reco/profile";
import { recommend } from "../reco/recommend";
import { applyFeedFilter, sourceTypesIn } from "./filter";
import { dedupeItems, interleave } from "./merge";
import { pilotFor } from "../pilot";
import { openingPicks, shortFilms } from "./opening";
import { readingShelf } from "./reading";
import { topTopics } from "./topics";
import {
  EMPTY_FILTER,
  STUDIO_PROVIDER,
  type FeedFilter,
  type FeedItem,
  type FeedPage,
  type SourceType,
  type TopicCount,
} from "./types";

type Catalog = {
  items: FeedItem[];
  scanned: number;
  source: FeedPage["source"];
  providers: string[];
  pinnedTopics: string[];
};

type Prepared = Catalog & { topics: TopicCount[]; sourceTypes: SourceType[] };

const TOPIC_LIMIT = 28;

let catalogCache: TtlCache<Prepared> | undefined;

async function loadCatalog(config: AppConfig): Promise<Catalog> {
  const [alphaxiv, openAlex, reading] = await Promise.all([
    loadAlphaxivCatalog(config).then(
      (catalog) => ({ catalog, error: null }),
      (error: unknown) => ({ catalog: null, error }),
    ),
    loadOpenAlexBuckets(config),
    readingShelf(),
  ]);
  const fieldBuckets = openAlex.filter((bucket): bucket is FeedItem[] => bucket !== null);

  if (!alphaxiv.catalog && fieldBuckets.length === 0 && !reading.length) {
    throw alphaxiv.error instanceof Error ? alphaxiv.error : new Error("No source could be loaded");
  }
  if (alphaxiv.error) {
    console.warn(
      `[feed] alphaXiv failed, serving other sources: ${
        alphaxiv.error instanceof Error ? alphaxiv.error.message : String(alphaxiv.error)
      }`,
    );
  }

  const providers: string[] = [];
  if (reading.length) providers.push("rss");
  if (alphaxiv.catalog) providers.push("alphaxiv");
  if (fieldBuckets.length > 0) providers.push("openalex");

  return {
    items: dedupeItems(interleave([alphaxiv.catalog?.items ?? [], ...fieldBuckets, reading])),
    scanned: reading.length + (alphaxiv.catalog?.scanned ?? 0) + fieldBuckets.reduce((sum, bucket) => sum + bucket.length, 0),
    source: alphaxiv.catalog?.source ?? null,
    providers,
    pinnedTopics: [...config.openAlex.fields.map((field) => field.label), "Computer Science"],
  };
}

function getCatalog(): Promise<Prepared> {
  const config = getConfig();
  catalogCache ??= new TtlCache<Prepared>(config.cacheTtlMs, 2);
  return catalogCache.get("catalog", async () => prepare(await loadShared(config)));
}

function prepare(catalog: Catalog): Prepared {
  return {
    ...catalog,
    topics: topTopics(catalog.items, TOPIC_LIMIT, catalog.pinnedTopics),
    sourceTypes: sourceTypesIn(catalog.items),
  };
}

function cacheKey(config: AppConfig): string {
  const shape = {
    lists: config.lists,
    source: config.feedSource,
    pageSize: config.pageSize,
    maxPages: config.maxPages,
    hot: config.hotFeedLimit,
    fields: config.openAlex.fields,
    perField: config.openAlex.perField,
    days: config.openAlex.days,
  };
  return createHash("sha256").update(JSON.stringify(shape)).digest("hex").slice(0, 16);
}

async function loadShared(config: AppConfig): Promise<Catalog> {
  if (!process.env.NEXT_RUNTIME || config.cacheTtlMs === 0) return loadCatalog(config);
  const packed = unstable_cache(
    async () => gzipSync(JSON.stringify(await loadCatalog(config))).toString("base64"),
    ["catalog-v8", cacheKey(config)],
    { revalidate: Math.max(60, Math.round(config.cacheTtlMs / 1000)), tags: ["catalog"] },
  );
  return JSON.parse(gunzipSync(Buffer.from(await packed(), "base64")).toString("utf8")) as Catalog;
}

function pageOf(catalog: Prepared, items: FeedItem[], cursor: number, limit: number): FeedPage {
  const start = Math.max(0, cursor);
  const end = start + limit;
  return {
    items: items.slice(start, end),
    nextCursor: end < items.length ? end : null,
    scanned: catalog.scanned,
    total: items.length,
    sourceTypes: catalog.sourceTypes,
    topics: catalog.topics,
    source: catalog.source,
    providers: catalog.providers,
  };
}

const studioCache = new TtlCache<FeedItem[]>(60_000, 1);
const STUDIO_LIMIT = 200;

async function fetchStudioItems(id?: string): Promise<FeedItem[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  const query = id ? "select=*&limit=1&id=eq." + encodeURIComponent(id) : `select=*&order=published_at.desc&limit=${STUDIO_LIMIT}`;
  const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/public_reels?${query}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error(`public_reels ${response.status}`);
  return toStudioItems(await response.json());
}

export async function getStudioItems(): Promise<FeedItem[]> {
  try {
    return await studioCache.get("public", fetchStudioItems);
  } catch {
    return [];
  }
}

const merged = new WeakMap<Prepared, { studio: FeedItem[]; value: Prepared }>();

async function getFullCatalog(): Promise<Prepared> {
  const [base, studio] = await Promise.all([getCatalog(), getStudioItems()]);
  if (studio.length === 0) return base;
  const hit = merged.get(base);
  if (hit && hit.studio === studio) return hit.value;
  // Keep the post ID (likes, discussions and trail links) when a reel arrives.
  const key = (item: FeedItem) => item.canonicalUrl.replace(/\/+$/, "").toLowerCase();
  const videos = new Map(studio.slice().reverse().map((item) => [key(item), item]));
  const posts = base.items.map((item) => {
    const video = videos.get(key(item));
    if (!video) return item;
    videos.delete(key(item));
    if (pilotFor(item.id) || shortFilms.has(item.id)) return item;
    return { ...item, editions: video.editions, editionId: video.editionId, explainer: video.explainer, thumbnailUrl: video.thumbnailUrl,
      summary: video.summary, details: video.details, topics: [...new Set([...item.topics, ...video.topics])] };
  });
  const value = prepare({
    ...base,
    items: dedupeItems(interleave([posts, studio.filter((item) => videos.has(key(item)))])),
    providers: [...base.providers, STUDIO_PROVIDER],
  });
  merged.set(base, { studio, value });
  return value;
}

const SIMILAR_LIMIT = 40;

function similarItems(catalog: Prepared, filter: FeedFilter, id: string): FeedItem[] {
  const index = indexFor(catalog);
  const source = index.byId.get(id);
  if (!source) return [];
  const allowed = new Set(applyFeedFilter(catalog.items, { ...filter, similarTo: null }).map((item) => item.id));
  const similar = similarDocs(index, id, (doc) => allowed.has(doc.item.id), SIMILAR_LIMIT).map((doc) => ({
    ...doc.item,
    whyRecommended: `Similar to ${source.item.title}`,
  }));
  return [source.item, ...similar];
}

function filtered(catalog: Prepared, filter: FeedFilter): FeedItem[] {
  if (filter.similarTo) return similarItems(catalog, filter, filter.similarTo);
  const items = applyFeedFilter(catalog.items, filter);
  if (!filter.videoOnly || filter.topic || filter.sourceTypes.length) return items;
  const first = openingPicks(items);
  return first.length ? [...first, ...items.filter(item => !first.includes(item))] : items;
}

export async function getFeedPage(
  cursor = 0,
  limit = 5,
  filter: FeedFilter = EMPTY_FILTER,
): Promise<FeedPage> {
  const catalog = await getFullCatalog();
  return pageOf(catalog, filtered(catalog, filter), cursor, limit);
}

export async function getFeedPageAt(
  id: string,
  limit = 5,
  filter: FeedFilter = EMPTY_FILTER,
): Promise<FeedPage> {
  const catalog = await getFullCatalog();
  const items = filtered(catalog, filter);
  const index = items.findIndex((item) => item.id === id);
  return pageOf(catalog, items, Math.max(0, index), limit);
}

export async function findItem(id: string): Promise<FeedItem | null> {
  try {
    const catalog = await getFullCatalog();
    return catalog.items.find((item) => item.id === id) ?? null;
  } catch {
    return null;
  }
}

export async function editionById(id: string) {
  if (!/^[a-f0-9-]{36}$/i.test(id)) return;
  const index = await getCatalogIndex();
  const cached = index?.docs.find(doc => doc.item.editionId === id);
  if (cached) return cached.item;
  // Older public shares can outlive the newest 200 releases.
  const [story] = await fetchStudioItems(id);
  if (!story?.editions) return;
  const original = index?.docs.find(doc => doc.item.canonicalUrl === story.canonicalUrl);
  return original ? { ...story, id: original.item.id } : story;
}

const MAX_RANKED = 300;
const indexes = new WeakMap<Prepared, Index>();

function indexFor(catalog: Prepared): Index {
  let index = indexes.get(catalog);
  if (!index) {
    index = buildIndex(catalog.items);
    indexes.set(catalog, index);
  }
  return index;
}

export async function getCatalogIndex(): Promise<Index | null> {
  try {
    return indexFor(await getFullCatalog());
  } catch {
    return null;
  }
}

export async function getRankedPage(
  profile: Profile,
  cursor: number,
  limit: number,
  filter: FeedFilter,
  seed: number,
  now: number,
  social?: Social,
  seen?: Record<string, number>,
  depth?: import("../depth").Level,
): Promise<FeedPage> {
  const catalog = await getFullCatalog();
  const allowed = new Set(applyFeedFilter(catalog.items, filter).map((item) => item.id));
  const cold = !profile.mass && !profile.seeds && !profile.follows.length && !profile.muted.length &&
    !profile.hidden.length;
  const opening = cold && !filter.topic && !filter.similarTo && !filter.sourceTypes.length
    ? openingPicks(catalog.items, filter.videoOnly ? undefined : seed).filter(item => allowed.has(item.id) && !seen?.[item.id])
    : [];
  const latest = catalog.items.find(item => item.editions && allowed.has(item.id) && !seen?.[item.id]);
  if (latest && opening.length && !opening.includes(latest)) opening.unshift(latest);
  // Keep the first film for newcomers, then make room for followed accounts.
  if (Object.keys(social?.items ?? {}).length) opening.splice(1);
  // Reserve positions before paging so loading page two never repeats a feature.
  const reserved = new Set(opening.map(item => item.id));
  const window = Math.min(MAX_RANKED, Math.max(0, cursor) + limit);
  const ranked = recommend(indexFor(catalog), profile, {
    now,
    seed,
    mixFields: !filter.topic && !filter.similarTo && !filter.videoOnly,
    count: Math.min(window, allowed.size - opening.length),
    allow: (doc) => allowed.has(doc.item.id) && !reserved.has(doc.item.id),
    social,
    seen,
    depth,
  });
  const start = Math.max(0, cursor);
  const end = start + limit;
  const ordered = ranked.map((entry) => ({ ...entry.doc.item, whyRecommended: entry.because.friends.length ? null : entry.reason }));
  opening.forEach((item, i) => ordered.splice(i < 3 ? i : 5 + (i - 3) * 3, 0, { ...item, whyRecommended: "Editor’s pick" }));
  const items = ordered.slice(start, Math.min(end, MAX_RANKED));
  return {
    items,
    nextCursor: end < Math.min(MAX_RANKED, allowed.size) && items.length === limit ? end : null,
    scanned: catalog.scanned,
    total: Math.min(MAX_RANKED, allowed.size),
    sourceTypes: catalog.sourceTypes,
    topics: catalog.topics,
    source: catalog.source,
    providers: catalog.providers,
  };
}
