import { describe, expect, it } from "vitest";
import { buildIndex } from "@/lib/reco/index-build";
import { applyEvent, EMPTY_PROFILE, type Subject } from "@/lib/reco/profile";
import { fatigueOf, recommend, sessionVector } from "@/lib/reco/recommend";
import type { FeedItem } from "@/lib/feed/types";
import { makeItem } from "./make-item";

const NOW = Date.parse("2026-12-04T12:00:00Z");
const HOUR = 3_600_000;

function paper(id: string, title: string, topics: string[], citations = 10): FeedItem {
  return { ...makeItem(id, { topics }), title, summary: `${title}. A careful study.`, publishedAt: "2026-11-25", citations };
}

function subject(item: FeedItem): Subject {
  return { id: item.id, title: item.title, summary: item.summary, topics: item.topics, authors: [] };
}

const ITEMS = [
  paper("q1", "Quantum error correction with surface codes", ["Physics"], 5),
  paper("q2", "Surface code thresholds for quantum memories", ["Physics"], 5),
  paper("e1", "Central bank inflation targets", ["Economics"], 80),
  paper("e2", "Wage growth and inflation expectations", ["Economics"], 70),
  paper("b1", "Gut microbiome and sleep quality", ["Biology"], 60),
];

describe("session intent", () => {
  it("only counts anchors from the last few hours, weighted toward the newest", () => {
    const old = applyEvent(EMPTY_PROFILE, { type: "save" }, subject(ITEMS[2]!), NOW - 30 * HOUR);
    expect(sessionVector(old, NOW).size).toBe(0);
    const fresh = applyEvent(old, { type: "save" }, subject(ITEMS[0]!), NOW - HOUR / 2);
    expect(sessionVector(fresh, NOW).has("quantum")).toBe(true);
    expect(sessionVector(fresh, NOW).has("inflation")).toBe(false);
  });

  it("lifts papers close to what you just opened", () => {
    const profile = applyEvent(EMPTY_PROFILE, { type: "open" }, subject(ITEMS[0]!), NOW - 10 * 60_000);
    const ranked = recommend(buildIndex(ITEMS), profile, { now: NOW, seed: 1, count: 5 });
    const q2 = ranked.find((entry) => entry.doc.item.id === "q2")!;
    expect(q2.parts.session).toBeGreaterThan(0.3);
    expect(ranked.findIndex((entry) => entry.doc.item.id === "q2")).toBeLessThan(2);
    expect(ranked[0]?.doc.item.id).not.toBe("q1");
  });
});

describe("fatigue", () => {
  it("grows with repeat views and caps at one", () => {
    expect(fatigueOf(undefined)).toBe(0);
    expect(fatigueOf(1)).toBe(0);
    expect(fatigueOf(2)).toBeCloseTo(1 / 3);
    expect(fatigueOf(9)).toBe(1);
  });

  it("sinks posts you keep scrolling past, but not ones you engaged with", () => {
    const index = buildIndex(ITEMS);
    const fresh = recommend(index, EMPTY_PROFILE, { now: NOW, seed: 1, count: 5 }).map((entry) => entry.doc.item.id);
    const tired = recommend(index, EMPTY_PROFILE, { now: NOW, seed: 1, count: 5, seen: { [fresh[0]!]: 5 } }).map((entry) => entry.doc.item.id);
    expect(tired.indexOf(fresh[0]!)).toBeGreaterThan(0);
    const saved = applyEvent(EMPTY_PROFILE, { type: "save" }, subject(ITEMS.find((item) => item.id === fresh[0])!), NOW - 40 * HOUR);
    const kept = recommend(index, saved, { now: NOW, seed: 1, count: 5, seen: { [fresh[0]!]: 5 } });
    expect(kept.find((entry) => entry.doc.item.id === fresh[0])!.parts.fatigue).toBe(0);
  });
});
