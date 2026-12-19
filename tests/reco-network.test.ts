import { describe, expect, it } from "vitest";
import { buildIndex, coauthorGraph, topicGraph } from "@/lib/reco/index-build";
import { applyEvent, EMPTY_PROFILE, parseProfile, topAuthors, type Subject } from "@/lib/reco/profile";
import { recommend } from "@/lib/reco/recommend";
import { buildSocial, EMPTY_SOCIAL, friendsPhrase, socialSchema } from "@/lib/reco/social";
import type { FeedItem } from "@/lib/feed/types";
import { makeItem } from "./make-item";

const NOW = Date.parse("2026-12-01T00:00:00Z");
const DAY = 86_400_000;

function paper(id: string, title: string, topics: string[], authors: string[], extra: Partial<FeedItem> = {}): FeedItem {
  return {
    ...makeItem(id, { topics }),
    title,
    summary: `${title}. A study.`,
    publishedAt: "2026-11-20",
    authors: authors.map((name) => ({ name, profileUrl: null, affiliation: null })),
    citations: 10,
    ...extra,
  };
}

function subject(item: FeedItem): Subject {
  return { id: item.id, title: item.title, summary: item.summary, topics: item.topics, authors: item.authors.map((a) => a.name) };
}

const ITEMS = [
  paper("p1", "Sparse networks train fast", ["Machine Learning", "Optimization"], ["Ada Lovelace", "Alan Turing"]),
  paper("p2", "Pruning at initialisation", ["Machine Learning", "Optimization"], ["Alan Turing", "Grace Hopper"], { citations: 3 }),
  paper("p3", "Gradient methods for convex problems", ["Optimization", "Mathematics"], ["Emmy Noether"], { citations: 3 }),
  paper("p4", "Convex relaxations in practice", ["Optimization", "Mathematics"], ["Emmy Noether"], { citations: 3 }),
  paper("p5", "Coral reef bleaching", ["Ecology"], ["Rachel Carson"], { citations: 200 }),
  paper("p6", "Forest carbon storage", ["Ecology"], ["Rachel Carson"], { citations: 150 }),
  paper("p7", "Ocean heat content", ["Climate"], ["Wangari Maathai"], { citations: 120 }),
];

describe("graphs", () => {
  it("links people who wrote together", () => {
    const graph = coauthorGraph([{ authors: ["a", "b"] }, { authors: ["a", "b", "c"] }]);
    expect(graph.get("a")?.get("b")).toBe(2);
    expect(graph.get("c")?.get("a")).toBe(1);
    expect(graph.get("a")?.has("a")).toBe(false);
  });

  it("links topics that keep appearing together", () => {
    const graph = topicGraph([{ topics: ["x", "y"] }, { topics: ["x", "y"] }, { topics: ["x"] }, { topics: ["z"] }]);
    expect(graph.get("x")?.get("y")).toBeGreaterThan(0.5);
    expect(graph.get("x")?.has("z")).toBe(false);
  });
});

describe("authors in the profile", () => {
  it("learns the authors of what you save, and keeps them when parsed", () => {
    const profile = applyEvent(EMPTY_PROFILE, { type: "save" }, subject(ITEMS[0]!), NOW);
    expect(topAuthors(profile)[0]?.author).toBe("ada lovelace");
    expect(parseProfile(JSON.parse(JSON.stringify(profile)))).toEqual(profile);
  });

  it("reads an old profile without authors", () => {
    const { authors: _authors, ...old } = applyEvent(EMPTY_PROFILE, { type: "save" }, subject(ITEMS[0]!), NOW);
    expect(_authors).toHaveProperty("ada lovelace");
    expect(parseProfile(old).authors).toEqual({});
  });
});

describe("recommend with people and topics", () => {
  const index = buildIndex(ITEMS);
  const options = { now: NOW, seed: 1, count: 7 };

  it("lifts papers by co-authors of an author you follow, and says who links them", () => {
    const profile = applyEvent(EMPTY_PROFILE, { type: "follow_author", author: "Ada Lovelace" }, null, NOW);
    const ranked = recommend(index, profile, options);
    const p2 = ranked.find((entry) => entry.doc.item.id === "p2")!;
    expect(p2.parts.author).toBeGreaterThan(0);
    expect(p2.reason).toBe("By Alan Turing, who writes with Ada Lovelace, who you follow");
    const before = recommend(index, EMPTY_PROFILE, options).find((entry) => entry.doc.item.id === "p2")!;
    expect(p2.score).toBeGreaterThan(before.score);
  });

  it("puts what friends liked higher and names them", () => {
    const social = buildSocial(
      [
        { itemId: "p4", friend: "Asha", topics: ["Optimization"], at: NOW - DAY },
        { itemId: "p4", friend: "Ben", topics: ["Optimization"], at: NOW - 2 * DAY },
      ],
      NOW,
    );
    const ranked = recommend(index, EMPTY_PROFILE, { ...options, social });
    const p4 = ranked.find((entry) => entry.doc.item.id === "p4")!;
    expect(p4.reason).toBe("Liked by Asha and 1 other friend");
    const baseline = recommend(index, EMPTY_PROFILE, options).map((entry) => entry.doc.item.id);
    expect(ranked.findIndex((entry) => entry.doc.item.id === "p4")).toBeLessThan(baseline.indexOf("p4"));
  });

  it("surfaces an eligible liked post early and respects exclusions", () => {
    const social = buildSocial([{itemId:"p4", friend:"Ana", topics:[], at:NOW}], NOW);
    const first = recommend(index, EMPTY_PROFILE, {...options, social, count:3});
    expect(first.map((row) => row.doc.item.id)).toContain("p4");
    const filtered = recommend(index, EMPTY_PROFILE, {...options, social, allow: doc => doc.item.id !== "p4"});
    expect(filtered.map((row) => row.doc.item.id)).not.toContain("p4");
  });

  it("leans toward topics friends like, even on papers they have not liked", () => {
    const social = buildSocial([{ itemId: "elsewhere", friend: "Asha", topics: ["Optimization"], at: NOW }], NOW);
    const ranked = recommend(index, EMPTY_PROFILE, { ...options, social });
    const p3 = ranked.find((entry) => entry.doc.item.id === "p3")!;
    expect(p3.parts.topic).toBeGreaterThan(0);
    expect(p3.reason).toBe("Your friends are reading about Optimization");
  });

  it("spreads interest to topics that sit next to yours", () => {
    let profile = applyEvent(EMPTY_PROFILE, { type: "save" }, subject(ITEMS[0]!), NOW);
    profile = applyEvent(profile, { type: "save" }, subject(ITEMS[1]!), NOW);
    profile = { ...profile, topics: { "Machine Learning": profile.topics["Machine Learning"]! } };
    const ranked = recommend(index, profile, { ...options, count: 7 });
    const p3 = ranked.find((entry) => entry.doc.item.id === "p3")!;
    const p7 = ranked.find((entry) => entry.doc.item.id === "p7")!;
    expect(p3.parts.topic).toBeGreaterThan(p7.parts.topic);
  });

  it("behaves exactly as before when there is no social data", () => {
    const profile = applyEvent(EMPTY_PROFILE, { type: "save" }, subject(ITEMS[4]!), NOW);
    const plain = recommend(index, profile, options).map((entry) => entry.doc.item.id);
    const empty = recommend(index, profile, { ...options, social: EMPTY_SOCIAL }).map((entry) => entry.doc.item.id);
    expect(empty).toEqual(plain);
  });
});

describe("social summary", () => {
  it("keeps the newest names, caps them, and scales topics to one", () => {
    const social = buildSocial(
      ["A", "B", "C", "D"].map((friend, offset) => ({ itemId: "x", friend, topics: ["T", "U"], at: NOW - offset * DAY })),
      NOW,
    );
    expect(social.items.x).toEqual(["A", "B", "C"]);
    expect(social.topics.T).toBe(1);
    expect(social.topics.U).toBeCloseTo(0.6);
  });

  it("validates what the browser sends", () => {
    expect(socialSchema.parse(undefined)).toEqual(EMPTY_SOCIAL);
    expect(socialSchema.safeParse({ items: { x: [] }, topics: {} }).success).toBe(false);
    expect(socialSchema.safeParse({ items: {}, topics: { T: 2 } }).success).toBe(false);
  });

  it("phrases friend counts", () => {
    expect(friendsPhrase(["Asha"], 1)).toBe("Liked by Asha");
    expect(friendsPhrase(["Asha", "Ben", "Cy"], 3)).toBe("Liked by Asha and 2 other friends");
  });
});

it("mixes fields beyond the preprint pool without displacing filtered or muted topics", () => {
  const many = Array.from({length: 30},(_,i)=>paper("p"+i,"Computing results "+i,["Computer Science"],["Author"],{citations:8000}));
  const others = ["Energy","Education","Ecology","History"].map((topic,i)=>paper("other"+i,topic+" research",[topic],["Researcher"],{
    summary:"An investigation with a descriptive summary long enough for a feed preview.",
    origin:{ provider:"openalex",label:topic,rank:1 },
  }));
  const index = buildIndex([...many,...others]);
  const results = recommend(index,{...EMPTY_PROFILE, muted:["Education"]},{now:NOW,seed:5,count:6,mixFields:true});
  const topics = results.map(row=>row.doc.item.topics[0]);
  expect(topics).not.toContain("Education");
  expect(new Set(topics).size).toBeGreaterThanOrEqual(3);
  expect(new Set(results.map(row=>row.doc.item.id)).size).toEqual(6);
});
