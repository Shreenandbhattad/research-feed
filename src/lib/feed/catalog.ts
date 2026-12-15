import "server-only";
import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { unstable_cache } from "next/cache";
import { TtlCache } from "../alphaxiv/cache";
import { loadAlphaxivCatalog } from "../alphaxiv/feed";
import { getConfig, type AppConfig } from "../config";
import { loadOpenAlexBuckets } from "../openalex/source";
import { SANDBOX_ITEMS } from "../sandbox/items";
import { STUDIO_PREFIX, toStudioItems } from "../studio/reels";
import { buildIndex, type Index } from "../reco/index-build";
import type { Social } from "../reco/social";
import type { Profile } from "../reco/profile";
import { recommend } from "../reco/recommend";
import { applyFeedFilter, sourceTypesIn } from "./filter";
import { dedupeItems, interleave } from "./merge";
import { topTopics } from "./topics";
import {
  EMPTY_FILTER,
  SANDBOX_PROVIDER,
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

const TOPIC_LIMIT = 16;

let catalogCache: TtlCache<Prepared> | undefined;

async function loadCatalog(config: AppConfig): Promise<Catalog> {
  const [alphaxiv, openAlex] = await Promise.all([
    loadAlphaxivCatalog(config).then(
      (catalog) => ({ catalog, error: null }),
      (error: unknown) => ({ catalog: null, error }),
    ),
    loadOpenAlexBuckets(config),
  ]);
  const fieldBuckets = openAlex.filter((bucket): bucket is FeedItem[] => bucket !== null);

  if (!alphaxiv.catalog && fieldBuckets.length === 0) {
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
  if (alphaxiv.catalog) providers.push("alphaxiv");
  if (fieldBuckets.length > 0) providers.push("openalex");

  return {
    items: dedupeItems(interleave([alphaxiv.catalog?.items ?? [], ...fieldBuckets])),
    scanned: (alphaxiv.catalog?.scanned ?? 0) + fieldBuckets.reduce((sum, bucket) => sum + bucket.length, 0),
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
    ["catalog-v1", cacheKey(config)],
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

async function fetchStudioItems(): Promise<FeedItem[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  const query = `select=*&order=published_at.desc&limit=${STUDIO_LIMIT}`;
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

async function generatedItems(): Promise<FeedItem[]> {
  return [...SANDBOX_ITEMS, ...(await getStudioItems())];
}

/**
 * Returns one page of the feed. The full list of explainers is small (tens of
 * videos), so it is built once per cache period and paged in memory; `cursor`
 * is an index into it.
 */
async function sandboxPage(filter: FeedFilter, cursor: number, limit: number, id?: string): Promise<FeedPage> {
  const items = applyFeedFilter(await generatedItems(), filter);
  const start = id === undefined ? Math.max(0, cursor) : Math.max(0, items.findIndex((item) => item.id === id));
  const end = start + limit;
  return {
    items: items.slice(start, end),
    nextCursor: end < items.length ? end : null,
    scanned: items.length,
    total: items.length,
    sourceTypes: sourceTypesIn(items),
    topics: [],
    source: null,
    providers: [SANDBOX_PROVIDER],
  };
}

export async function getFeedPage(
  cursor = 0,
  limit = 5,
  filter: FeedFilter = EMPTY_FILTER,
): Promise<FeedPage> {
  if (filter.generatedOnly) return sandboxPage(filter, cursor, limit);
  const catalog = await getCatalog();
  return pageOf(catalog, applyFeedFilter(catalog.items, filter), cursor, limit);
}

export async function getFeedPageAt(
  id: string,
  limit = 5,
  filter: FeedFilter = EMPTY_FILTER,
): Promise<FeedPage> {
  if (filter.generatedOnly) return sandboxPage(filter, 0, limit, id);
  const catalog = await getCatalog();
  const items = applyFeedFilter(catalog.items, filter);
  const index = items.findIndex((item) => item.id === id);
  return pageOf(catalog, items, Math.max(0, index), limit);
}

export async function findItem(id: string): Promise<FeedItem | null> {
  const sandbox = SANDBOX_ITEMS.find((item) => item.id === id);
  if (sandbox) return sandbox;
  if (id.startsWith(STUDIO_PREFIX)) return (await getStudioItems()).find((item) => item.id === id) ?? null;
  try {
    const catalog = await getCatalog();
    return catalog.items.find((item) => item.id === id) ?? null;
  } catch {
    return null;
  }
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
    return indexFor(await getCatalog());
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
): Promise<FeedPage> {
  if (filter.generatedOnly) return sandboxPage(filter, cursor, limit);
  const catalog = await getCatalog();
  const allowed = new Set(applyFeedFilter(catalog.items, filter).map((item) => item.id));
  const window = Math.min(MAX_RANKED, Math.max(0, cursor) + limit);
  const ranked = recommend(indexFor(catalog), profile, {
    now,
    seed,
    count: Math.min(window, allowed.size),
    allow: (doc) => allowed.has(doc.item.id),
    social,
    seen,
  });
  const start = Math.max(0, cursor);
  const end = start + limit;
  const items = ranked.slice(start, end).map((entry) => ({ ...entry.doc.item, whyRecommended: entry.reason }));
  return {
    items,
    nextCursor: end < ranked.length || (end < Math.min(MAX_RANKED, allowed.size) && ranked.length === window) ? end : null,
    scanned: catalog.scanned,
    total: Math.min(MAX_RANKED, allowed.size),
    sourceTypes: catalog.sourceTypes,
    topics: catalog.topics,
    source: catalog.source,
    providers: catalog.providers,
  };
}
