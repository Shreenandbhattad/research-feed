import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_FILTER, GENERATED_FILTER, SANDBOX_PROVIDER, VIDEO_FILTER } from "@/lib/feed/types";
import { SANDBOX_ITEMS } from "@/lib/sandbox/items";
import { fixture } from "./load-fixture";

function respond(url: URL): Response {
  if (url.host === "api.openalex.org") {
    const filter = url.searchParams.get("filter") ?? "";
    if (filter.includes("subfield.id:2003")) return new Response(fixture("openalex-finance.json"));
    return new Response("busy", { status: 503 });
  }
  const sort = url.searchParams.get("sort");
  if (sort === "Hot" && url.searchParams.get("pageNum") === "0") return new Response(fixture("feed-hot-page0.json"));
  return new Response(JSON.stringify({ papers: [] }));
}

describe("getFeedPage (all sources)", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("ALPHAXIV_API_KEY", "");
    vi.stubEnv("FEED_SOURCE", "feed-api");
    vi.stubEnv("FEED_LISTS", "Hot:30 Days");
    vi.stubEnv("FEED_MAX_PAGES", "1");
    vi.stubEnv("OPENALEX_FIELDS", "finance,history");
    vi.stubEnv("OPENALEX_API_KEY", "secret-key");
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("mixes alphaXiv and OpenAlex items and survives a failing field", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL) => respond(new URL(String(input)))));
    const { getFeedPage } = await import("@/lib/feed/catalog");

    const page = await getFeedPage(0, 10);
    expect(page.items.map((item) => item.id)).toEqual([
      "alphaxiv:2611.harness-cg",
      "openalex:W1825609847",
      "alphaxiv:2611.24778",
      "openalex:W3196334736",
      "alphaxiv:2611.glm-5",
    ]);
    expect(page.providers).toEqual(["alphaxiv", "openalex"]);
    expect(page.topics[0]).toEqual({ name: "Finance", count: 2 });
    expect(page.topics.some((topic) => topic.name === "History")).toBe(false);

    const originals = await getFeedPage(0, 10, VIDEO_FILTER);
    expect(originals.items.map((item) => item.id)).toEqual(["alphaxiv:2611.24778", "alphaxiv:2611.glm-5"]);
    expect(originals.items.every((item) => item.origin.provider !== SANDBOX_PROVIDER)).toBe(true);

    const sandbox = await getFeedPage(0, 10, GENERATED_FILTER);
    expect(sandbox.items.map((item) => item.id)).toEqual(SANDBOX_ITEMS.slice(0, 10).map((item) => item.id));
    expect(sandbox.providers).toEqual([SANDBOX_PROVIDER]);
    expect(page.items.some((item) => item.origin.provider === SANDBOX_PROVIDER)).toBe(false);

    const finance = await getFeedPage(0, 10, { ...EMPTY_FILTER, topic: "Finance" });
    expect(finance.items.map((item) => item.id)).toEqual(["openalex:W1825609847", "openalex:W3196334736"]);
  });

  it("serves OpenAlex alone when alphaXiv is down, without leaking the key in logs", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = new URL(String(input));
        return url.host === "api.openalex.org" ? respond(url) : new Response("down", { status: 500 });
      }),
    );
    const { getFeedPage } = await import("@/lib/feed/catalog");
    const page = await getFeedPage(0, 10);
    expect(page.items.map((item) => item.id)).toEqual(["openalex:W1825609847", "openalex:W3196334736"]);
    expect(page.source).toBeNull();
    const logged = warn.mock.calls.flat().join(" ");
    expect(logged).toContain("History");
    expect(logged).not.toContain("secret-key");
  });

  it("fails when every source fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 500 })));
    const { getFeedPage } = await import("@/lib/feed/catalog");
    await expect(getFeedPage(0, 10)).rejects.toThrow();
  });
});
