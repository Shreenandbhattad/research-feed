import { z } from "zod";
import { DAY_MS, DEFAULT_CONFIG, SIGNALS, type RecoConfig, type SignalType } from "./config";
import { termWeights, unit } from "./text";

export type Anchor = { id: string; title: string; terms: [string, number][]; at: number; kind: SignalType };

export type Profile = {
  v: 1;
  t: number;
  terms: Record<string, number>;
  topics: Record<string, number>;
  authors: Record<string, number>;
  follows: string[];
  muted: string[];
  hidden: string[];
  anchors: Anchor[];
  mass: number;
  seeds: number;
};

export type Subject = { id: string; title: string; summary: string; topics: string[]; authors: string[] };

export type SignalEvent = { type: SignalType; topic?: string; author?: string };

export const EMPTY_PROFILE: Profile = { v: 1, t: 0, terms: {}, topics: {}, authors: {}, follows: [], muted: [], hidden: [], anchors: [], mass: 0, seeds: 0 };

const MAX_HIDDEN = 500;
const MAX_FOLLOWS = 100;
const MAX_MUTED = 50;
const MAX_AUTHORS = 80;
const AUTHORS_PER_PAPER = 6;

function decay(profile: Profile, now: number, halfLifeDays: number): Profile {
  if (profile.t === 0 || now <= profile.t) return profile;
  const factor = 0.5 ** ((now - profile.t) / (halfLifeDays * DAY_MS));
  const scale = (record: Record<string, number>) => {
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(record)) {
      const next = value * factor;
      if (Math.abs(next) >= 0.005) out[key] = next;
    }
    return out;
  };
  return { ...profile, terms: scale(profile.terms), topics: scale(profile.topics), authors: scale(profile.authors), mass: profile.mass * factor };
}

function prune(terms: Record<string, number>, limit: number): Record<string, number> {
  const entries = Object.entries(terms).filter(([, value]) => Math.abs(value) >= 0.01);
  if (entries.length <= limit) return Object.fromEntries(entries);
  entries.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  return Object.fromEntries(entries.slice(0, limit));
}

export function subjectTerms(subject: Subject): Map<string, number> {
  return unit(termWeights(subject.title, subject.summary));
}

export function applyEvent(
  profile: Profile,
  event: SignalEvent,
  subject: Subject | null,
  now: number,
  config: RecoConfig = DEFAULT_CONFIG,
): Profile {
  const base = decay(profile, now, config.profileHalfLifeDays);
  let next: Profile = { ...base, t: now };
  const weight = config.signalWeights[event.type];

  if (event.type === "mute_topic" && event.topic) {
    const muted = [...new Set([...next.muted, event.topic])].slice(-MAX_MUTED);
    const topics = { ...next.topics };
    delete topics[event.topic];
    return { ...next, muted, topics };
  }
  if (event.type === "follow_author" && event.author) {
    return { ...next, follows: [...new Set([...next.follows, event.author.toLowerCase()])].slice(-MAX_FOLLOWS) };
  }
  if (!subject) return next;

  if (event.type === "hide" || event.type === "less") {
    next = { ...next, hidden: [...new Set([...next.hidden, subject.id])].slice(-MAX_HIDDEN) };
  }
  if (event.type === "more") {
    next = { ...next, muted: next.muted.filter((topic) => !subject.topics.includes(topic)) };
  }
  if (weight === 0) return next;

  const terms = { ...next.terms };
  for (const [term, value] of subjectTerms(subject)) terms[term] = (terms[term] ?? 0) + weight * value;
  const topics = { ...next.topics };
  subject.topics.slice(0, 4).forEach((topic, index) => {
    topics[topic] = (topics[topic] ?? 0) + weight * (index === 0 ? 0.7 : 0.5);
  });

  const authors = { ...next.authors };
  subject.authors.slice(0, AUTHORS_PER_PAPER).forEach((name, index) => {
    const key = name.toLowerCase();
    authors[key] = (authors[key] ?? 0) + weight * (index === 0 ? 0.6 : 0.4);
  });

  let anchors = next.anchors;
  if (weight >= 2) {
    const entry: Anchor = {
      id: subject.id,
      title: subject.title,
      terms: [...subjectTerms(subject)].sort((a, b) => b[1] - a[1]).slice(0, 25),
      at: now,
      kind: event.type,
    };
    anchors = [...anchors.filter((anchor) => anchor.id !== subject.id), entry].slice(-config.maxAnchors);
  }
  const mass = Math.max(0, next.mass + Math.max(0, weight));
  const seeds = next.seeds + (event.type === "seed" ? 1 : 0);
  return {
    ...next,
    terms: prune(terms, config.maxTerms),
    topics: prune(topics, 60),
    authors: prune(authors, MAX_AUTHORS),
    anchors,
    mass,
    seeds,
  };
}

export function confidence(profile: Profile, config: RecoConfig = DEFAULT_CONFIG): number {
  return Math.min(1, profile.mass / config.confidenceMass);
}

export function topInterests(profile: Profile, count = 6): { topic: string; weight: number }[] {
  return Object.entries(profile.topics)
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([topic, weight]) => ({ topic, weight }));
}

export function topTerms(profile: Profile, count = 12): string[] {
  return Object.entries(profile.terms)
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([term]) => term);
}

const finite = z.number().finite();
const profileSchema = z.object({
  v: z.literal(1),
  t: finite.min(0),
  terms: z.record(z.string().max(40), finite).default({}),
  topics: z.record(z.string().max(120), finite).default({}),
  authors: z.record(z.string().max(120), finite).default({}),
  follows: z.array(z.string().max(120)).max(MAX_FOLLOWS).default([]),
  muted: z.array(z.string().max(120)).max(MAX_MUTED).default([]),
  hidden: z.array(z.string().max(200)).max(MAX_HIDDEN).default([]),
  anchors: z
    .array(
      z.object({
        id: z.string().max(200),
        title: z.string().max(300),
        terms: z.array(z.tuple([z.string().max(40), finite])).max(30),
        at: finite,
        kind: z.enum(SIGNALS).default("save"),
      }),
    )
    .max(30)
    .default([]),
  mass: finite.min(0).default(0),
  seeds: z.number().int().min(0).max(1000).default(0),
});

export function parseProfile(input: unknown): Profile {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return EMPTY_PROFILE;
  const value = parsed.data;
  return {
    ...value,
    terms: prune(value.terms, DEFAULT_CONFIG.maxTerms),
    topics: prune(value.topics, 60),
    authors: prune(value.authors, MAX_AUTHORS),
  };
}

export function parseProfileJson(raw: string | null): Profile {
  if (!raw) return EMPTY_PROFILE;
  try {
    return parseProfile(JSON.parse(raw));
  } catch {
    return EMPTY_PROFILE;
  }
}

export function isSignal(value: unknown): value is SignalType {
  return typeof value === "string" && (SIGNALS as readonly string[]).includes(value);
}

export function topAuthors(profile: Profile, count = 8): { author: string; weight: number }[] {
  return Object.entries(profile.authors)
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([author, weight]) => ({ author, weight }));
}
