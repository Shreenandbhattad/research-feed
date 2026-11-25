import "server-only";
import { getConfig, type AppConfig } from "../config";
import { applyFeedFilter, sourceTypesIn } from "../feed/filter";
import { topTopics } from "../feed/topics";
import { EMPTY_FILTER, type FeedFilter, type FeedItem, type FeedPage } from "../feed/types";
import { toPlainText } from "../format";
import { TtlCache } from "./cache";
import { buildFeedUrl, feedPaperToItem, parseFeedResponse } from "./feed-api";
import { fetchJson, fetchText, mapWithConcurrency, UpstreamError } from "./http";
import { alphaxivPaperToItem } from "./item";
import { fetchHotFeedViaMcp } from "./mcp";
import { parsePaperPage } from "./paper-page";
import type { Collection, HotCandidate } from "./types";

type Catalog = { items: FeedItem[]; scanned: number; source: FeedPage["source"] };

const PAPER_PAGE_CONCURRENCY = 6;

let catalogCache: TtlCache<Catalog> | undefined;

const FEED_PAGE_CONCURRENCY = 4;

/**
 * Reads each configured list (e.g. Hot, then Likes) from the public feed API.
 * Explainers are spread thinly through the lists (on 2026-11-24: 14 in the top
 * 121 Hot papers, 5 in the top 550 by likes), so several pages of each list are
 * fetched in parallel. Papers already seen in an earlier list are skipped, so
 * Hot papers keep their Hot rank. A failed page is logged and skipped.
 */
async function loadFromFeedApi(config: AppConfig): Promise<Catalog> {
  const requests = config.lists.flatMap((collection) =>
    Array.from({ length: config.maxPages }, (_, pageNum) => ({ collection, pageNum })),
  );
  let lastError: unknown;
  const pages = await mapWithConcurrency(requests, FEED_PAGE_CONCURRENCY, async (request) => {
    const url = buildFeedUrl(config.apiUrl, request.collection, request.pageNum, config.pageSize);
    try {
      const papers = parseFeedResponse(
        // Feed pages can be 4-5 MB (full author profiles), over Next's 2 MB fetch-cache
        // limit. The parsed catalog is cached in memory instead, so skip the fetch cache.
        await fetchJson(url, { revalidateSeconds: null, timeoutMs: 20_000 }),
      );
      if (papers === null) {
        throw new UpstreamError(
          "The alphaXiv feed response had no paper list (its format may have changed)",
          null,
          url,
        );
      }
      return papers;
    } catch (error) {
      lastError = error;
      console.warn(
        `[feed] ${request.collection.sort}/${request.collection.interval} page ${request.pageNum} failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return null;
    }
  });

  if (pages.every((page) => page === null)) {
    throw lastError instanceof Error
      ? lastError
      : new UpstreamError("Could not load the alphaXiv feed", null, config.apiUrl);
  }

  const items: FeedItem[] = [];
  const seen = new Set<string>();
  const ranks = new Map<Collection, number>();
  let scanned = 0;
  requests.forEach(({ collection }, index) => {
    for (const paper of pages[index] ?? []) {
      const rank = (ranks.get(collection) ?? 0) + 1;
      ranks.set(collection, rank);
      if (seen.has(paper.universal_paper_id)) continue;
      seen.add(paper.universal_paper_id);
      scanned += 1;
      items.push(feedPaperToItem(paper, collection, rank, config.baseUrl));
    }
  });
  return { items, scanned, source: "feed-api" };
}

/**
 * Documented fallback: Hot paper IDs from the MCP `get_hot_feed` tool, then
 * each paper's /abs page for its explainer and metadata. Needs an API key.
 */
async function loadFromMcp(config: AppConfig): Promise<Catalog> {
  if (!config.apiKey) throw new Error("The MCP source needs ALPHAXIV_API_KEY to be set");
  const candidates = await fetchHotFeedViaMcp({
    mcpUrl: config.mcpUrl,
    apiKey: config.apiKey,
    limit: config.hotFeedLimit,
    baseUrl: config.baseUrl,
  });
  const hot: Collection = { sort: "Hot", interval: "30 Days", label: "Hot" };
  const items = await mapWithConcurrency(candidates, PAPER_PAGE_CONCURRENCY, (candidate) =>
    loadPaperItem(config, candidate, hot),
  );
  return {
    items: items.filter((item): item is FeedItem => item !== null),
    scanned: candidates.length,
    source: "mcp",
  };
}

async function loadPaperItem(
  config: AppConfig,
  candidate: HotCandidate,
  collection: Collection,
): Promise<FeedItem | null> {
  try {
    const html = await fetchText(`${config.baseUrl}/abs/${encodeURIComponent(candidate.id)}`, {
      revalidateSeconds: config.cacheTtlMs / 1000,
    });
    const paper = html ? parsePaperPage(html, config.baseUrl) : null;
    if (!paper) return null;
    return alphaxivPaperToItem(
      {
        id: candidate.id,
        title: toPlainText(paper.title),
        summary: toPlainText(paper.abstract),
        authors: paper.authors,
        topics: [],
        publishedAt: paper.publishedAt,
        pageUrl: paper.canonicalUrl || candidate.url,
        views: paper.views,
        likes: paper.likes,
        comments: paper.comments,
        explainer: paper.explainer,
      },
      collection,
      candidate.rank,
    );
  } catch (error) {
    console.warn(
      `[feed] Skipping ${candidate.id}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return null;
  }
}

async function loadCatalog(config: AppConfig): Promise<Catalog> {
  if (config.feedSource === "mcp") return loadFromMcp(config);
  if (config.feedSource === "feed-api" || !config.apiKey) return loadFromFeedApi(config);
  try {
    return await loadFromFeedApi(config);
  } catch (error) {
    console.warn(
      `[feed] Feed API failed, falling back to MCP: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    return loadFromMcp(config);
  }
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

const TOPIC_LIMIT = 12;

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
    topics: topTopics(catalog.items, TOPIC_LIMIT),
    source: catalog.source,
  };
}
