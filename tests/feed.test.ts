import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fixture } from "./load-fixture";

// This fixture exercises the paper providers in isolation from the bundled reading shelf.
vi.mock("@/lib/feed/reading", () => ({ readingShelf: async () => [] }));

const API = "https://api.alphaxiv.org/papers/v3/feed";

function respond(url: URL): Response {
  const sort = url.searchParams.get("sort");
  const page = url.searchParams.get("pageNum");
  if (sort === "Hot" && page === "0") return new Response(fixture("feed-hot-page0.json"));
  if (sort === "Likes" && page === "0") return new Response(fixture("feed-likes-page0.json"));
  return new Response(JSON.stringify({ papers: [] }));
}

describe("getFeedPage (feed API)", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("ALPHAXIV_API_KEY", "");
    vi.stubEnv("FEED_SOURCE", "auto");
    vi.stubEnv("FEED_LISTS", "Hot:30 Days,Likes:All time");
    vi.stubEnv("FEED_PAGE_SIZE", "50");
    vi.stubEnv("FEED_MAX_PAGES", "2");
    vi.stubEnv("CACHE_TTL_SECONDS", "60");
    vi.stubEnv("OPENALEX_FIELDS", "none");
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("merges Hot then Likes, keeps papers without video, and de-duplicates", async () => {
    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = new URL(String(input));
      expect(`${url.origin}${url.pathname}`).toBe(API);
      return respond(url);
    });
    vi.stubGlobal("fetch", fetchMock);
    const { getFeedPage } = await import("@/lib/feed/catalog");

    const page = await getFeedPage(0, 2);
    expect(page.source).toBe("feed-api");
    expect(page.total).toBe(4);
    expect(page.sourceTypes).toEqual(["paper"]);
    expect(page.items.map((item) => [item.id, item.origin.label, item.origin.rank])).toEqual([
      ["alphaxiv:2611.harness-cg", "Hot", 1],
      ["alphaxiv:2611.24778", "Hot", 2],
    ]);
    expect(page.items[0]?.explainer).toBeNull();
    expect(page.nextCursor).toBe(2);

    const rest = await getFeedPage(2, 2);
    expect(rest.items.map((item) => [item.id, item.origin.label, item.origin.rank])).toEqual([
      ["alphaxiv:2611.glm-5", "Hot", 3],
      ["alphaxiv:2611.23001", "Most liked", 2],
    ]);
    expect(rest.nextCursor).toBeNull();
    // Two pages per list, fetched once and then served from the cache.
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("reports the most common topics in the catalog", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL) => respond(new URL(String(input)))));
    const { getFeedPage } = await import("@/lib/feed/catalog");
    const page = await getFeedPage(0, 1);
    expect(page.topics[0]).toEqual({ name: "cs.LG", count: 4 });
  });

  it("starts a page at a given item and falls back to the start", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL) => respond(new URL(String(input)))));
    const { getFeedPageAt } = await import("@/lib/feed/catalog");
    const videos = { sourceTypes: [], videoOnly: true, similarTo: null, topic: null };

    const page = await getFeedPageAt("alphaxiv:2611.glm-5", 1, videos);
    expect(page.items.map((item) => item.id)).toEqual(["alphaxiv:2611.glm-5"]);
    expect(page.nextCursor).toBe(2);

    const missing = await getFeedPageAt("alphaxiv:nope", 1, videos);
    expect(missing.items.map((item) => item.id)).toEqual(["alphaxiv:2611.24778"]);
  });

  it("pages through a filtered view of the catalog", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL) => respond(new URL(String(input)))));
    const { getFeedPage } = await import("@/lib/feed/catalog");

    const videos = await getFeedPage(0, 2, { sourceTypes: [], videoOnly: true, similarTo: null, topic: null });
    expect(videos.total).toBe(3);
    expect(videos.items.map((item) => item.id)).toEqual(["alphaxiv:2611.24778", "alphaxiv:2611.glm-5"]);
    expect(videos.nextCursor).toBe(2);

    const last = await getFeedPage(2, 2, { sourceTypes: [], videoOnly: true, similarTo: null, topic: null });
    expect(last.items.map((item) => item.id)).toEqual(["alphaxiv:2611.23001"]);
    expect(last.nextCursor).toBeNull();

    const articles = await getFeedPage(0, 5, { sourceTypes: ["article"], videoOnly: false, similarTo: null, topic: null });
    expect(articles.items).toEqual([]);
    expect(articles.total).toBe(0);
    expect(articles.sourceTypes).toEqual(["paper"]);
  });

  it("keeps the feed when one list fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = new URL(String(input));
        if (url.searchParams.get("sort") === "Likes") return new Response("nope", { status: 400 });
        return respond(url);
      }),
    );
    const { getFeedPage } = await import("@/lib/feed/catalog");
    const page = await getFeedPage(0, 10);
    expect(page.items.map((item) => item.id)).toEqual([
      "alphaxiv:2611.harness-cg",
      "alphaxiv:2611.24778",
      "alphaxiv:2611.glm-5",
    ]);
  });

  it("errors clearly when the response format is unrecognised", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ message: "moved" }))));
    const { getFeedPage } = await import("@/lib/feed/catalog");
    await expect(getFeedPage(0, 5)).rejects.toThrow(/no paper list/);
  });
});
