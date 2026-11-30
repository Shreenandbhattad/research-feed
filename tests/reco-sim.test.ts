import { describe, expect, it } from "vitest";
import { DAY_MS } from "@/lib/reco/config";
import { buildIndex, type Doc, type Index } from "@/lib/reco/index-build";
import { applyEvent, EMPTY_PROFILE, type Profile, type Subject } from "@/lib/reco/profile";
import { quality, random, recommend } from "@/lib/reco/recommend";
import type { FeedItem } from "@/lib/feed/types";
import { makeItem } from "./make-item";

const NOW = Date.parse("2026-12-01T00:00:00Z");
const TOPICS = ["Economics", "Politics", "Psychology", "History", "Finance", "Biology", "Climate", "Robotics"];
const SESSIONS = 12;
const PAGE = 10;

function vocabulary(next: () => number): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const topic of TOPICS) {
    out[topic] = Array.from({ length: 30 }, (_, index) => `${topic.toLowerCase().slice(0, 4)}word${index}x`);
  }
  out.shared = Array.from({ length: 60 }, (_, index) => `sharedterm${index}z`);
  void next;
  return out;
}

function catalog(seed: number): FeedItem[] {
  const next = random(seed);
  const words = vocabulary(next);
  const pickWords = (list: string[], count: number) => Array.from({ length: count }, () => list[Math.floor(next() * list.length)]!);
  const items: FeedItem[] = [];
  for (const topic of TOPICS) {
    for (let index = 0; index < 150; index += 1) {
      const cross = next() < 0.1 ? TOPICS[Math.floor(next() * TOPICS.length)]! : null;
      const own = words[topic]!;
      const title = [...pickWords(own, 5), ...pickWords(words.shared!, 2)].join(" ");
      const summary = [...pickWords(own, 22), ...(cross ? pickWords(words[cross]!, 10) : []), ...pickWords(words.shared!, 18)].join(" ");
      const age = Math.floor(next() * 120);
      items.push({
        ...makeItem(`${topic}-${index}`, { topics: cross && cross !== topic ? [topic, cross] : [topic] }),
        title,
        summary,
        publishedAt: new Date(NOW - age * DAY_MS).toISOString().slice(0, 10),
        citations: Math.floor(Math.exp(next() * 4)),
        origin: { provider: "sim", label: topic, rank: index },
      });
    }
  }
  return items;
}

function subject(doc: Doc): Subject {
  return { id: doc.item.id, title: doc.item.title, summary: doc.item.summary, topics: doc.item.topics, authors: [] };
}

type Ranker = (index: Index, profile: Profile, seen: Set<string>, session: number) => Doc[];

const engine: Ranker = (index, profile, seen, session) =>
  recommend(index, profile, { now: NOW, seed: session + 1, count: PAGE, allow: (doc) => !seen.has(doc.item.id) }).map((entry) => entry.doc);

const baseline =
  (order: (index: Index, next: () => number) => Doc[]): Ranker =>
  (index, _profile, seen, session) =>
    order(index, random(session + 99)).filter((doc) => !seen.has(doc.item.id)).slice(0, PAGE);

const RANDOM = baseline((index, next) => [...index.docs].map((doc) => [next(), doc] as const).sort((a, b) => a[0] - b[0]).map(([, doc]) => doc));
const POPULAR = baseline((index) => [...index.docs].sort((a, b) => quality(b, index) - quality(a, index)));
const NEWEST = baseline((index) => [...index.docs].sort((a, b) => (b.at ?? 0) - (a.at ?? 0)));

type Outcome = { early: number; late: number; bothTopics: number; explore: number; distinct: number };

function simulate(ranker: Ranker, index: Index, users: string[][], seed: number): Outcome {
  const next = random(seed);
  let early = 0;
  let late = 0;
  let lateLists = 0;
  let both = 0;
  let pairs = 0;
  let distinct = 0;
  for (const liked of users) {
    let profile = EMPTY_PROFILE;
    const seen = new Set<string>();
    for (let session = 0; session < SESSIONS; session += 1) {
      const shown = ranker(index, profile, seen, session);
      const hits = shown.filter((doc) => doc.topics.some((topic) => liked.includes(topic))).length / PAGE;
      if (session === 0) early += hits;
      if (session >= 4) {
        late += hits;
        lateLists += 1;
        distinct += new Set(shown.map((doc) => doc.primary)).size;
        if (liked.length === 2) {
          pairs += 1;
          if (liked.every((topic) => shown.some((doc) => doc.primary === topic))) both += 1;
        }
      }
      const time = NOW + session * DAY_MS;
      for (const doc of shown) {
        seen.add(doc.item.id);
        const likes = doc.topics.some((topic) => liked.includes(topic));
        const roll = next();
        if (likes && roll < 0.5) profile = applyEvent(profile, { type: "save" }, subject(doc), time);
        else if (likes && roll < 0.7) profile = applyEvent(profile, { type: "open" }, subject(doc), time);
        else if (!likes && roll < 0.6) profile = applyEvent(profile, { type: "skip" }, subject(doc), time);
        else if (!likes && roll < 0.65) profile = applyEvent(profile, { type: "hide" }, subject(doc), time);
      }
    }
  }
  return { early: early / users.length, late: late / lateLists, bothTopics: pairs ? both / pairs : 1, explore: 0, distinct: distinct / lateLists };
}

function exploreShare(index: Index, users: string[][]): number {
  let explore = 0;
  let total = 0;
  for (const liked of users) {
    let profile = EMPTY_PROFILE;
    for (const doc of index.docs.filter((entry) => liked.includes(entry.primary)).slice(0, 6)) {
      profile = applyEvent(profile, { type: "save" }, subject(doc), NOW);
    }
    const ranked = recommend(index, profile, { now: NOW, seed: 3, count: 30 });
    explore += ranked.filter((entry) => entry.explore).length;
    total += ranked.length;
  }
  return explore / total;
}

describe("simulated users", () => {
  const index = buildIndex(catalog(42));
  const next = random(5);
  const users: string[][] = Array.from({ length: 40 }, (_, user) => {
    const first = TOPICS[Math.floor(next() * TOPICS.length)]!;
    if (user % 2 === 0) return [first];
    const rest = TOPICS.filter((topic) => topic !== first);
    return [first, rest[Math.floor(next() * rest.length)]!];
  });

  const results = {
    engine: simulate(engine, index, users, 11),
    random: simulate(RANDOM, index, users, 11),
    popular: simulate(POPULAR, index, users, 11),
    newest: simulate(NEWEST, index, users, 11),
  };
  const share = exploreShare(index, users);

  it("learns each user's taste far better than non-personal baselines", () => {
    console.info(
      Object.entries(results)
        .map(([name, r]) => `${name.padEnd(8)} first session ${r.early.toFixed(2)}  later sessions ${r.late.toFixed(2)}  topics per page ${r.distinct.toFixed(1)}`)
        .join("\n") + `\nexploration share ${share.toFixed(2)}  both interests shown ${results.engine.bothTopics.toFixed(2)}`,
    );
    expect(results.engine.late).toBeGreaterThan(0.6);
    for (const name of ["random", "popular", "newest"] as const) {
      expect(results.engine.late).toBeGreaterThan(results[name].late * 2);
    }
  });

  it("covers both interests for people with two", () => {
    expect(results.engine.bothTopics).toBeGreaterThan(0.8);
  });

  it("keeps some variety and a share of exploration", () => {
    expect(results.engine.distinct).toBeGreaterThanOrEqual(2);
    expect(share).toBeGreaterThan(0.08);
    expect(share).toBeLessThan(0.25);
  });
});
