import { describe, expect, it } from "vitest";
import { DAY_MS } from "@/lib/reco/config";
import { buildIndex } from "@/lib/reco/index-build";
import { applyEvent, confidence, EMPTY_PROFILE, parseProfile, parseProfileJson, topInterests, type Subject } from "@/lib/reco/profile";
import { quality, random, recency, recommend } from "@/lib/reco/recommend";
import { cosine, termWeights, tokens, unit } from "@/lib/reco/text";
import type { FeedItem } from "@/lib/feed/types";
import { makeItem } from "./make-item";

const NOW = Date.parse("2026-12-01T00:00:00Z");

function paper(id: string, title: string, summary: string, topics: string[], extra: Partial<FeedItem> = {}): FeedItem {
  return { ...makeItem(id, { topics }), title, summary, publishedAt: "2026-11-20", ...extra };
}

function subject(item: FeedItem): Subject {
  return { id: item.id, title: item.title, summary: item.summary, topics: item.topics, authors: item.authors.map((a) => a.name) };
}

const ITEMS = [
  paper("a1", "Inflation expectations and central bank credibility", "We study inflation expectations, monetary policy and central bank communication.", ["Economics"], { citations: 40 }),
  paper("a2", "Monetary policy shocks and household inflation expectations", "Household surveys reveal how monetary policy shocks move inflation expectations.", ["Economics"], { citations: 5 }),
  paper("b1", "Transformers for protein folding", "A transformer model predicts protein structure from sequence with attention.", ["Biology"], { citations: 90 }),
  paper("b2", "Attention models for protein design", "We train an attention model to design protein sequences.", ["Biology"], { citations: 2 }),
  paper("c1", "Voter turnout after electoral reform", "Electoral reform changed voter turnout and party competition in local elections.", ["Politics"], { citations: 12 }),
  paper("c2", "Party polarisation and voter trust", "Polarisation between parties lowers voter trust in elections.", ["Politics"], { citations: 7, publishedAt: "2026-06-01" }),
];

describe("text", () => {
  it("tokenises, drops stop words and numbers, and stems lightly", () => {
    expect(tokens("The Models were learning 2024 policies")).toEqual(["model", "learn", "policy"]);
  });

  it("weights title words double and keeps vectors unit length", () => {
    const weights = termWeights("inflation", "inflation inflation policy");
    expect(weights.get("inflation")).toBeCloseTo(1 + Math.log(4));
    expect(weights.get("policy")).toBeCloseTo(1);
    const vector = unit(weights);
    expect(cosine(vector, vector)).toBeCloseTo(1);
  });
});

describe("profile", () => {
  it("learns terms and topics from a save, with an anchor for explanations", () => {
    const profile = applyEvent(EMPTY_PROFILE, { type: "save" }, subject(ITEMS[0]!), NOW);
    expect(profile.terms.inflation).toBeGreaterThan(0);
    expect(profile.topics.Economics).toBeCloseTo(3 * 0.7);
    expect(profile.anchors[0]).toMatchObject({ id: "a1", kind: "save" });
    expect(confidence(profile)).toBeCloseTo(0.5);
  });

  it("halves old interest after one half-life", () => {
    const first = applyEvent(EMPTY_PROFILE, { type: "save" }, subject(ITEMS[0]!), NOW);
    const later = applyEvent(first, { type: "view" }, subject(ITEMS[4]!), NOW + 45 * DAY_MS);
    expect(later.topics.Economics).toBeCloseTo(first.topics.Economics! / 2);
  });

  it("pushes away from hidden and 'less like this' items", () => {
    const profile = applyEvent(EMPTY_PROFILE, { type: "less" }, subject(ITEMS[2]!), NOW);
    expect(profile.topics.Biology).toBeLessThan(0);
    expect(profile.hidden).toContain("b1");
    expect(profile.mass).toBe(0);
  });

  it("mutes and follows", () => {
    const muted = applyEvent(EMPTY_PROFILE, { type: "mute_topic", topic: "Politics" }, null, NOW);
    expect(muted.muted).toEqual(["Politics"]);
    const followed = applyEvent(muted, { type: "follow_author", author: "Ada Lovelace" }, null, NOW);
    expect(followed.follows).toEqual(["ada lovelace"]);
  });

  it("rejects junk when parsing", () => {
    expect(parseProfile({ v: 2 })).toEqual(EMPTY_PROFILE);
    expect(parseProfileJson("not json")).toEqual(EMPTY_PROFILE);
    const saved = applyEvent(EMPTY_PROFILE, { type: "seed" }, subject(ITEMS[1]!), NOW);
    expect(parseProfileJson(JSON.stringify(saved))).toEqual(saved);
    expect(topInterests(saved)[0]?.topic).toBe("Economics");
  });
});

describe("index and priors", () => {
  const index = buildIndex(ITEMS);

  it("gives rare words more weight than common ones", () => {
    expect(index.idf.get("protein")!).toBeGreaterThan(1);
    expect(index.byId.get("a1")?.vec.size).toBeGreaterThan(0);
  });

  it("scores quality within each cohort and decays recency", () => {
    expect(quality(index.byId.get("b1")!, index)).toBeGreaterThan(quality(index.byId.get("b2")!, index));
    expect(recency(index.byId.get("c1")!, NOW, 30)).toBeGreaterThan(recency(index.byId.get("c2")!, NOW, 30));
  });

  it("makes a repeatable random stream", () => {
    const a = random(7);
    const b = random(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe("recommend", () => {
  const index = buildIndex(ITEMS);
  const options = { now: NOW, seed: 1, count: 6 };

  it("ranks by quality and freshness on day one, with a reason for each", () => {
    const ranked = recommend(index, EMPTY_PROFILE, options);
    expect(ranked).toHaveLength(6);
    expect(ranked[0]?.doc.item.id).toBe("b1");
    expect(ranked.every((entry) => entry.reason.length > 0)).toBe(true);
  });

  it("moves similar papers to the top after two saves, and says why", () => {
    let profile = applyEvent(EMPTY_PROFILE, { type: "save" }, subject(ITEMS[0]!), NOW);
    profile = applyEvent(profile, { type: "seed" }, subject(ITEMS[4]!), NOW);
    const ranked = recommend(index, profile, options);
    const top = ranked.slice(0, 2).map((entry) => entry.doc.item.id);
    expect(top).toContain("a2");
    expect(top).not.toContain("a1");
    const a2 = ranked.find((entry) => entry.doc.item.id === "a2")!;
    expect(a2.reason).toMatch(/Similar to "Inflation expectations|Matches your interest in Economics/);
  });

  it("never shows hidden posts or muted topics", () => {
    let profile = applyEvent(EMPTY_PROFILE, { type: "hide" }, subject(ITEMS[2]!), NOW);
    profile = applyEvent(profile, { type: "mute_topic", topic: "Politics" }, null, NOW);
    const ids = recommend(index, profile, options).map((entry) => entry.doc.item.id);
    expect(ids).not.toContain("b1");
    expect(ids.some((id) => id.startsWith("c"))).toBe(false);
  });

  it("boosts followed authors", () => {
    const withAuthor = ITEMS.map((item) =>
      item.id === "c2"
        ? { ...item, publishedAt: "2026-11-25", authors: [{ name: "Ada Lovelace", profileUrl: null, affiliation: null }] }
        : item,
    );
    const profile = applyEvent(EMPTY_PROFILE, { type: "follow_author", author: "Ada Lovelace" }, null, NOW);
    const ranked = recommend(buildIndex(withAuthor), profile, options);
    expect(ranked[0]?.doc.item.id).toBe("c2");
    expect(ranked[0]?.reason).toBe("By Ada Lovelace, who you follow");
  });

  it("is deterministic for the same seed", () => {
    const profile = applyEvent(EMPTY_PROFILE, { type: "save" }, subject(ITEMS[2]!), NOW);
    const first = recommend(index, profile, options).map((entry) => entry.doc.item.id);
    const second = recommend(index, profile, options).map((entry) => entry.doc.item.id);
    expect(first).toEqual(second);
  });
});
