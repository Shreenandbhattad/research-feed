import { describe, expect, it } from "vitest";
import { FIELDS, parseFields } from "@/lib/openalex/fields";
import { buildWorksUrl, parseWorksResponse, reconstructAbstract, workToItem } from "@/lib/openalex/works";
import { fixture } from "./load-fixture";

const FINANCE = FIELDS.find((field) => field.key === "finance")!;

describe("parseFields", () => {
  it("reads field keys in order and ignores repeats", () => {
    expect(parseFields("history, finance,history").map((field) => field.label)).toEqual(["History", "Finance"]);
  });

  it("turns everything off with none", () => {
    expect(parseFields("none")).toEqual([]);
  });

  it("rejects unknown fields", () => {
    expect(() => parseFields("astrology")).toThrow(/unknown field/);
  });
});

describe("OpenAlex works", () => {
  it("rebuilds an abstract from its inverted index", () => {
    expect(reconstructAbstract({ markets: [1, 4], Stock: [0], move: [2], and: [3] })).toBe("Stock markets move and markets");
    expect(reconstructAbstract(null)).toBe("");
  });

  it("builds a filtered, most cited first query for recent core journal work", () => {
    const url = new URL(buildWorksUrl(FINANCE, { perField: 25, days: 120, apiKey: "k", today: new Date("2026-11-26T00:00:00Z") }));
    expect(url.origin + url.pathname).toBe("https://api.openalex.org/works");
    const filter = url.searchParams.get("filter")!;
    expect(filter).toContain("primary_topic.subfield.id:2003");
    expect(filter).toContain("primary_location.source.is_core:true");
    expect(filter).toContain("from_publication_date:2026-07-29");
    expect(url.searchParams.get("sort")).toBe("cited_by_count:desc");
    expect(url.searchParams.get("per-page")).toBe("25");
    expect(url.searchParams.get("api_key")).toBe("k");
    expect(buildWorksUrl(FINANCE, { perField: 5, days: 30, apiKey: undefined, today: new Date() })).not.toContain("api_key");
  });

  it("skips malformed works and returns null without a results list", () => {
    const works = parseWorksResponse(JSON.parse(fixture("openalex-finance.json")));
    expect(works?.map((work) => work.id)).toEqual(["https://openalex.org/W1825609847", "https://openalex.org/W3196334736"]);
    expect(parseWorksResponse({ message: "nope" })).toBeNull();
  });

  it("maps a work to a feed item that links to its DOI", () => {
    const [work] = parseWorksResponse(JSON.parse(fixture("openalex-finance.json"))) ?? [];
    const item = workToItem(work!, FINANCE, 1);
    expect(item).toMatchObject({
      id: "openalex:W1825609847",
      sourceType: "paper",
      sourceStatus: "peer-reviewed",
      title: "A Century of Stock Market Liquidity and Trading Costs",
      publisher: "Financial Management",
      publishedAt: "2026-10-27",
      canonicalUrl: "https://doi.org/10.1111/fima.70074",
      explainer: null,
      community: null,
      whyRecommended: "#1 in new Finance research",
      origin: { provider: "openalex", label: "Finance", rank: 1 },
    });
    expect(item.topics[0]).toBe("Finance");
    expect(item.authors[0]).toEqual({
      name: "Charles M. Jones",
      profileUrl: "https://orcid.org/0000-0003-3376-4755",
      affiliation: "Columbia University",
    });
    expect(item.summary.length).toBeGreaterThan(200);
  });

  it("marks repository copies as preprints and falls back to the landing page", () => {
    const [work] = parseWorksResponse(JSON.parse(fixture("openalex-finance.json"))) ?? [];
    const preprint = {
      ...work!,
      doi: null,
      primary_location: { landing_page_url: "https://ssrn.com/abstract=1", source: { display_name: "SSRN", type: "repository" } },
    };
    const item = workToItem(preprint, FINANCE, 2);
    expect(item.sourceStatus).toBe("preprint");
    expect(item.canonicalUrl).toBe("https://ssrn.com/abstract=1");
  });
});

describe("pastDate", () => {
  it("drops dates in the future and keeps real ones", async () => {
    const { pastDate } = await import("@/lib/openalex/works");
    const now = Date.parse("2026-12-02T00:00:00Z");
    expect(pastDate("2027-11-30", now)).toBeNull();
    expect(pastDate("2026-11-20", now)).toBe("2026-11-20");
    expect(pastDate(null, now)).toBeNull();
  });
});
