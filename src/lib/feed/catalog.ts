import "server-only";
import { TtlCache } from "../alphaxiv/cache";
import { loadAlphaxivCatalog } from "../alphaxiv/feed";
import { getConfig, type AppConfig } from "../config";
import { loadOpenAlexBuckets } from "../openalex/source";
import { rulesReel } from "../reel/rules";
import { verifyReel } from "../reel/verify";
import { applyFeedFilter, sourceTypesIn } from "./filter";
import { dedupeItems, interleave } from "./merge";
import { topTopics } from "./topics";
import { EMPTY_FILTER, type FeedFilter, type FeedItem, type FeedPage } from "./types";

type Catalog = {
  items: FeedItem[];
  scanned: number;
  source: FeedPage["source"];
  providers: string[];
  pinnedTopics: string[];
};

const TOPIC_LIMIT = 16;

let catalogCache: TtlCache<Catalog> | undefined;

function withReel(item: FeedItem): FeedItem {
  if (item.explainer || item.reel) return item;
  const draft = rulesReel(item.summary);
  if (!draft) return item;
  const { script } = verifyReel(draft, item.summary);
  return script ? { ...item, reel: script } : item;
}

async function loadCatalog(config: AppConfig): Promise<Catalog> {
  const [alphaxiv, openAlex] = await Promise.all([
    loadAlphaxivCatalog(config).then(
      (catalog) => ({ catalog, error: null }),
      (error: unknown) => ({ catalog: null, error }),
    ),
    loadOpenAlexBuckets(config),
  ]);
  const fieldBuckets = openAlex
    .filter((bucket): bucket is FeedItem[] => bucket !== null)
    .map((bucket) => bucket.map((item, index) => (index < config.reelsPerField ? withReel(item) : item)));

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

function getCatalog(): Promise<Catalog> {
  const config = getConfig();
  catalogCache ??= new TtlCache<Catalog>(config.cacheTtlMs, 2);
  return catalogCache.get("catalog", () => loadCatalog(config));
}

function pageOf(catalog: Catalog, items: FeedItem[], cursor: number, limit: number): FeedPage {
  const start = Math.max(0, cursor);
  const end = start + limit;
  return {
    items: items.slice(start, end),
    nextCursor: end < items.length ? end : null,
    scanned: catalog.scanned,
    total: items.length,
    sourceTypes: sourceTypesIn(catalog.items),
    topics: topTopics(catalog.items, TOPIC_LIMIT, catalog.pinnedTopics),
    source: catalog.source,
    providers: catalog.providers,
  };
}

/**
 * Returns one page of the feed. The full list of explainers is small (tens of
 * videos), so it is built once per cache period and paged in memory; `cursor`
 * is an index into it.
 */
export async function getFeedPage(
  cursor = 0,
  limit = 5,
  filter: FeedFilter = EMPTY_FILTER,
): Promise<FeedPage> {
  const catalog = await getCatalog();
  return pageOf(catalog, applyFeedFilter(catalog.items, filter), cursor, limit);
}

export async function getFeedPageAt(
  id: string,
  limit = 5,
  filter: FeedFilter = EMPTY_FILTER,
): Promise<FeedPage> {
  const catalog = await getCatalog();
  const items = applyFeedFilter(catalog.items, filter);
  const index = items.findIndex((item) => item.id === id);
  return pageOf(catalog, items, Math.max(0, index), limit);
}
