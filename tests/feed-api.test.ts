import { describe, expect, it } from "vitest";
import {
  buildFeedUrl,
  extractPaperArray,
  feedPaperToItem,
  parseFeedResponse,
} from "@/lib/alphaxiv/feed-api";
import { parseLists } from "@/lib/config";
import { fixture } from "./load-fixture";

const HOT = { sort: "Hot", interval: "30 Days", label: "Hot" };
const BASE = "https://www.alphaxiv.org";

describe("feed API parsing", () => {
  it("builds the feed URL the way alphaXiv's client does", () => {
    expect(buildFeedUrl("https://api.alphaxiv.org", HOT, 0, 50)).toBe(
      "https://api.alphaxiv.org/papers/v3/feed?pageNum=0&sort=Hot&pageSize=50&interval=30+Days&topics=%5B%5D&linkBlogs=true",
    );
  });

  it("finds the paper list under common wrappers", () => {
    const paper = { universal_paper_id: "x", title: "t" };
    expect(extractPaperArray([paper])).toEqual([paper]);
    expect(extractPaperArray({ papers: [paper] })).toEqual([paper]);
    expect(extractPaperArray({ data: { papers: [paper] } })).toEqual([paper]);
    expect(extractPaperArray({ whatever: [paper], page: 1 })).toEqual([paper]);
    expect(extractPaperArray({ message: "nope" })).toBeNull();
  });

  it("skips malformed papers instead of failing", () => {
    const papers = parseFeedResponse(JSON.parse(fixture("feed-likes-page0.json")));
    expect(papers?.map((p) => p.universal_paper_id)).toEqual(["2611.24778", "2611.23001"]);
  });

  it("maps a paper with an explainer to a feed item", () => {
    const [, paper] = parseFeedResponse(JSON.parse(fixture("feed-hot-page0.json"))) ?? [];
    const item = feedPaperToItem(paper!, HOT, 2, BASE);
    const hash = "57d63d7eeaf715a27195b3d7c681c025bda4aa5fb41f9ae93017dda935a0d9d7";
    expect(item).toMatchObject({
      id: "alphaxiv:2611.24778",
      sourceType: "paper",
      sourceStatus: "preprint",
      publisher: "arXiv",
      publishedAt: "2026-11-18T17:24:00.000Z",
      canonicalUrl: "https://arxiv.org/abs/2611.24778",
      topics: ["cs.LG"],
      entities: [],
      storyIds: [],
      summary: "Summary of Counterfactual World Models: JEPAs That Reason About \"What If\".",
      thumbnailUrl: `https://explainers.assets.alphaxiv.org/${hash}.jpg`,
      whyRecommended: "#2 on alphaXiv Hot",
      origin: { provider: "alphaxiv", label: "Hot", rank: 2 },
      community: {
        name: "alphaXiv",
        url: "https://www.alphaxiv.org/abs/2611.24778",
        discussionUrl: "https://www.alphaxiv.org/abs/2611.24778#discussion",
        views: 7696,
        likes: 414,
        comments: null,
      },
      explainer: {
        src: `https://explainers.assets.alphaxiv.org/${hash}.mp4`,
        poster: `https://explainers.assets.alphaxiv.org/${hash}.jpg`,
        captions: `https://explainers.assets.alphaxiv.org/${hash}.vtt`,
      },
    });
    expect(item?.authors).toEqual([
      { name: "Randall Balestriero", profileUrl: "https://www.alphaxiv.org/@randall-balestriero", affiliation: "Brown University" },
      { name: "Yann LeCun", profileUrl: "https://www.alphaxiv.org/@yann-lecun", affiliation: "NYU" },
      { name: "Kerda Varaku", profileUrl: null, affiliation: null },
    ]);
  });

  it("keeps papers without an explainer as text items", () => {
    const [first] = parseFeedResponse(JSON.parse(fixture("feed-hot-page0.json"))) ?? [];
    const item = feedPaperToItem(first!, HOT, 1, BASE);
    expect(item).toMatchObject({
      id: "alphaxiv:2611.harness-cg",
      sourceType: "paper",
      explainer: null,
      thumbnailUrl: null,
      whyRecommended: "#1 on alphaXiv Hot",
    });
    expect(item.title.length).toBeGreaterThan(0);
  });

  it("links alphaXiv-only papers to alphaXiv and names no publisher", () => {
    const [, , third] = parseFeedResponse(JSON.parse(fixture("feed-hot-page0.json"))) ?? [];
    const item = feedPaperToItem(third!, HOT, 3, BASE);
    expect(item.canonicalUrl).toBe("https://www.alphaxiv.org/abs/2611.glm-5");
    expect(item.publisher).toBeNull();
  });

  it("labels the list in the reason for non-Hot lists", () => {
    const [, paper] = parseFeedResponse(JSON.parse(fixture("feed-hot-page0.json"))) ?? [];
    const likes = { sort: "Likes", interval: "All time", label: "Most liked" };
    expect(feedPaperToItem(paper!, likes, 4, BASE).whyRecommended).toBe("#4 in alphaXiv Most liked");
  });

  it("rejects unsafe author slugs", () => {
    const [, second] = parseFeedResponse(JSON.parse(fixture("feed-hot-page0.json"))) ?? [];
    const tampered = {
      ...second!,
      full_authors_v2: [{ full_name: "X", researcher: { slug: "../../evil?x=1" } }],
    };
    expect(feedPaperToItem(tampered, HOT, 1, BASE).authors[0]?.profileUrl).toBeNull();
  });
});

describe("parseLists", () => {
  it("parses sort:interval pairs with labels", () => {
    expect(parseLists("Hot:30 Days, Likes:All time")).toEqual([
      { sort: "Hot", interval: "30 Days", label: "Hot" },
      { sort: "Likes", interval: "All time", label: "Most liked" },
    ]);
  });

  it("rejects unknown sorts and intervals", () => {
    expect(() => parseLists("Trending:30 Days")).toThrow(/unknown sort/);
    expect(() => parseLists("Hot:Forever")).toThrow(/unknown interval/);
  });
});
