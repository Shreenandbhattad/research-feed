import { DAY_MS, DEFAULT_CONFIG, type RecoConfig } from "./config";
import { buildIndex, type Doc, type Index } from "./index-build";
import { confidence, topInterests, type Anchor, type Profile } from "./profile";
import { EMPTY_SOCIAL, friendsPhrase, type Social } from "./social";
import { cosine, unit } from "./text";
import type { FeedItem } from "../feed/types";

export type Parts = {
  relevance: number;
  topic: number;
  recency: number;
  quality: number;
  novelty: number;
  follow: number;
  author: number;
  social: number;
  session: number;
  fatigue: number;
  repeat: number;
};

export type Because = {
  author: { name: string; partner: string | null } | null;
  nearTopic: { topic: string; from: string } | null;
  friendTopic: string | null;
  friends: string[];
};
export type Ranked = { doc: Doc; score: number; parts: Parts; because: Because; explore: boolean; reason: string };
export type RecommendOptions = {
  now: number;
  seed: number;
  count: number;
  mixFields?: boolean;
  allow?: (doc: Doc) => boolean;
  config?: RecoConfig;
  social?: Social;
  seen?: Record<string, number>;
  depth?: import("../depth").Level;
};

const ANCHOR_VERB: Record<string, string> = {
  seed: "you picked",
  save: "you saved",
  open: "you read",
  share: "you shared",
  complete: "you watched",
  more: "you asked for more like",
  follow_topic: "you follow",
  like: "you liked",
};

export function random(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function profileVector(profile: Profile, index: Index): Map<string, number> {
  const weighted = new Map<string, number>();
  for (const [term, weight] of Object.entries(profile.terms)) weighted.set(term, weight * (index.idf.get(term) ?? index.maxIdf));
  return unit(weighted);
}

function topicAffinity(profile: Profile, doc: Doc): number {
  let scale = 0;
  for (const value of Object.values(profile.topics)) scale = Math.max(scale, Math.abs(value));
  if (scale === 0) return 0;
  let best = 0;
  let worst = 0;
  for (const topic of doc.topics) {
    const value = profile.topics[topic] ?? 0;
    if (value > best) best = value;
    if (value < worst) worst = value;
  }
  return clamp((best + worst) / scale, -1, 1);
}

function nearbyTopic(profile: Profile, doc: Doc, index: Index): { value: number; topic: string; from: string } | null {
  let scale = 0;
  for (const value of Object.values(profile.topics)) scale = Math.max(scale, value);
  if (scale <= 0) return null;
  let best: { value: number; topic: string; from: string } | null = null;
  for (const [liked, weight] of Object.entries(profile.topics)) {
    if (weight <= 0) continue;
    const links = index.topicLinks.get(liked);
    if (!links) continue;
    for (const topic of doc.topics) {
      if (topic === liked) continue;
      const value = (weight / scale) * (links.get(topic) ?? 0);
      if (value > 0 && (!best || value > best.value)) best = { value, topic, from: liked };
    }
  }
  return best;
}

function friendTopic(social: Social, doc: Doc): { value: number; topic: string } | null {
  let best: { value: number; topic: string } | null = null;
  for (const topic of doc.topics) {
    const value = social.topics[topic] ?? 0;
    if (value > 0 && (!best || value > best.value)) best = { value, topic };
  }
  return best;
}

function authorAffinity(
  profile: Profile,
  doc: Doc,
  index: Index,
  follows: Set<string>,
  learnedPeak: number,
): { value: number; name: string; partner: string | null } | null {
  const learned = (name: string) => (learnedPeak > 0 ? Math.max(0, profile.authors[name] ?? 0) / learnedPeak : 0);
  let best: { value: number; name: string; partner: string | null } | null = null;
  const offer = (value: number, name: string, partner: string | null) => {
    if (value > 0 && (!best || value > best.value)) best = { value, name, partner };
  };
  for (const name of doc.authors) {
    if (follows.has(name)) continue;
    offer(0.8 * learned(name), name, null);
    for (const [partner, together] of index.coauthors.get(name) ?? []) {
      if (partner === name) continue;
      const strength = follows.has(partner) ? 1 : learned(partner);
      if (strength >= 0.3) offer(0.8 * strength * Math.min(1, (together + 1) / 3), name, partner);
    }
  }
  return best;
}

export function quality(doc: Doc, index: Index): number {
  let base = 0.35;
  if (doc.metric !== null) base = clamp(Math.log1p(doc.metric) / (index.cohortScale.get(doc.cohort) ?? 1), 0, 1);
  if (doc.item.sourceStatus === "peer-reviewed") base += 0.08;
  if (doc.item.explainer) base += 0.08;
  return clamp(base, 0, 1);
}

export function recency(doc: Doc, now: number, halfLifeDays: number): number {
  if (doc.at === null) return 0.4;
  const age = Math.max(0, (now - doc.at) / DAY_MS);
  return 0.5 ** (age / halfLifeDays);
}

function excluded(doc: Doc, muted: Set<string>, hidden: Set<string>): boolean {
  if (hidden.has(doc.item.id)) return true;
  return doc.topics.some((topic) => muted.has(topic));
}

function short(title: string): string {
  return title.length > 64 ? `${title.slice(0, 61).trimEnd()}...` : title;
}

function bestAnchor(doc: Doc, anchors: Anchor[]): { anchor: Anchor; similarity: number } | null {
  let best: { anchor: Anchor; similarity: number } | null = null;
  for (const anchor of anchors) {
    if (anchor.id === doc.item.id) continue;
    const similarity = cosine(doc.vec, new Map(anchor.terms));
    if (!best || similarity > best.similarity) best = { anchor, similarity };
  }
  return best;
}

function display(index: Index, name: string): string {
  return index.names.get(name) ?? name;
}

function explain(ranked: Omit<Ranked, "reason">, profile: Profile, confident: boolean, index: Index): string {
  const { doc, parts, explore, because } = ranked;
  const field = doc.primary;
  const interests = topInterests(profile, 3);
  if (explore) {
    const near = interests[0]?.topic;
    return near ? `Something different, near your interest in ${near}` : "Something different, to widen your feed";
  }
  if (parts.follow > 0) {
    const author = doc.item.authors.find((entry) => profile.follows.includes(entry.name.toLowerCase()));
    if (author) return `By ${author.name}, who you follow`;
  }
  if (because.friends.length > 0) return friendsPhrase(because.friends, because.friends.length);
  if (because.author && parts.author >= 0.3) {
    const { name, partner } = because.author;
    if (partner) {
      const followed = profile.follows.includes(partner);
      return `By ${display(index, name)}, who writes with ${display(index, partner)}${followed ? ", who you follow" : ""}`;
    }
    return `By ${display(index, name)}, whose work you keep reading`;
  }
  if (confident) {
    const anchor = bestAnchor(doc, profile.anchors);
    if (anchor && anchor.similarity >= 0.12) {
      return `Similar to "${short(anchor.anchor.title)}", which ${ANCHOR_VERB[anchor.anchor.kind] ?? "you saved"}`;
    }
    const topic = doc.topics.find((entry) => (profile.topics[entry] ?? 0) > 0);
    if (topic && parts.topic > 0.25) return `Matches your interest in ${topic}`;
    if (because.nearTopic && parts.topic > 0.2) return `${because.nearTopic.topic}, close to your interest in ${because.nearTopic.from}`;
    if (parts.relevance > 0.35) return "Close to what you have been reading";
  }
  if (because.friendTopic) return `Your friends are reading about ${because.friendTopic}`;
  if (parts.quality >= 0.75 && doc.item.citations) return `Highly cited in new ${field} research`;
  if (parts.quality >= 0.75 && doc.item.community) return `Among the most discussed on ${doc.item.community.name}`;
  if (parts.recency >= 0.8) return `New in ${field}`;
  return doc.item.whyRecommended ?? `Popular in ${field}`;
}

export function sessionVector(profile: Profile, now: number, config: RecoConfig = DEFAULT_CONFIG): Map<string, number> {
  const since = now - config.sessionWindowHours * 3_600_000;
  const sum = new Map<string, number>();
  for (const anchor of profile.anchors) {
    if (anchor.at < since || anchor.at > now + 60_000) continue;
    const weight = 0.5 ** ((now - anchor.at) / (config.sessionHalfLifeHours * 3_600_000));
    for (const [term, value] of anchor.terms) sum.set(term, (sum.get(term) ?? 0) + weight * value);
  }
  return unit(sum);
}

export function fatigueOf(count: number | undefined): number {
  if (!count || count < 2) return 0;
  return Math.min(1, (count - 1) / 3);
}

export function recommend(index: Index, profile: Profile, options: RecommendOptions): Ranked[] {
  const config = options.config ?? DEFAULT_CONFIG;
  const muted = new Set(profile.muted);
  const hidden = new Set(profile.hidden);
  const conf = confidence(profile, config);
  const confident = conf >= 0.25;
  const vector = profileVector(profile, index);
  const follows = new Set(profile.follows);
  const social = options.social ?? EMPTY_SOCIAL;
  const seen = options.seen ?? {};
  const sessionStart = options.now - config.sessionWindowHours * 3_600_000;
  const anchored = new Set(profile.anchors.filter((anchor) => anchor.at < sessionStart).map((anchor) => anchor.id));
  const justSeen = new Set(profile.anchors.filter((anchor) => anchor.at >= sessionStart).map((anchor) => anchor.id));
  const session = sessionVector(profile, options.now, config);
  let learnedPeak = 0;
  for (const value of Object.values(profile.authors)) learnedPeak = Math.max(learnedPeak, value);

  const pool = index.docs.filter((doc) => !excluded(doc, muted, hidden) && (options.allow ? options.allow(doc) : true));
  if (pool.length === 0) return [];

  const raw = pool.map((doc) => {
    const own = topicAffinity(profile, doc);
    const near = own === 0 ? nearbyTopic(profile, doc, index) : null;
    const friends = friendTopic(social, doc);
    const topic = clamp(
      (own !== 0 ? own : (near?.value ?? 0) * config.topicSpread) + config.friendTopicShare * (friends?.value ?? 0),
      -1,
      1,
    );
    const because: Because = {
      author: null,
      nearTopic: near && near.value * config.topicSpread > 0.1 ? { topic: near.topic, from: near.from } : null,
      friendTopic: friends && friends.value >= 0.5 ? friends.topic : null,
      friends: social.items[doc.item.id] ?? [],
    };
    return { doc, cos: vector.size ? cosine(doc.vec, vector) : 0, topic, because };
  });
  let peak = 0;
  for (const entry of raw) peak = Math.max(peak, entry.cos);

  const { weights } = config;
  const spare = weights.relevance * (1 - conf);
  const relevanceWeight = weights.relevance * conf;
  const recencyWeight = weights.recency + spare * 0.4;
  const qualityWeight = weights.quality + spare * 0.6;

  const scored = raw.map(({ doc, cos, topic, because }) => {
    const author = authorAffinity(profile, doc, index, follows, learnedPeak);
    const relevance = peak > 0 ? cos / peak : cos;
    const blended = clamp(0.7 * relevance + 0.3 * topic, -1, 1);
    const parts: Parts = {
      relevance: clamp(relevance, -1, 1),
      topic,
      recency: recency(doc, options.now, config.recencyHalfLifeDays),
      quality: quality(doc, index),
      novelty: confident ? clamp(1 - Math.max(0, blended), 0, 1) : 0.5,
      follow: doc.authors.some((name) => follows.has(name)) ? 1 : 0,
      author: author?.value ?? 0,
      social: Math.min(1, because.friends.length / 2),
      session: session.size && !justSeen.has(doc.item.id) ? Math.max(0, cosine(doc.vec, session)) : 0,
      fatigue: justSeen.has(doc.item.id) || anchored.has(doc.item.id) ? 0 : fatigueOf(seen[doc.item.id]),
      repeat: justSeen.has(doc.item.id) ? 1 : 0,
    };
    const fit = options.depth === "deep" ? doc.item.sourceType === "paper"
      : options.depth === "quick" && (!!doc.item.explainer || doc.item.sourceType === "article" || doc.item.sourceType === "newsletter");
    // A preference, never a filter. Keep the personalized relevance and fatigue signals.
    const score =
      (fit ? 0.12 : 0) +
      relevanceWeight * blended +
      recencyWeight * parts.recency +
      qualityWeight * parts.quality +
      weights.novelty * parts.novelty * 0.3 +
      config.followBoost * parts.follow +
      config.authorBoost * parts.author +
      config.socialBoost * parts.social +
      config.sessionBoost * parts.session -
      config.fatigue * parts.fatigue -
      config.justSeenPenalty * parts.repeat;
    return { doc, score, parts, because: { ...because, author: author ? { name: author.name, partner: author.partner } : null } };
  });
  scored.sort((a, b) => b.score - a.score || (a.doc.item.id < b.doc.item.id ? -1 : 1));

  const candidates = scored.slice(0, Math.max(config.candidates, options.count));
  const low = candidates[candidates.length - 1]?.score ?? 0;
  const high = candidates[0]?.score ?? 1;
  const span = high - low || 1;
  const normal = candidates.map((entry) => (entry.score - low) / span);
  const nearest = candidates.map(() => 0);
  const taken = new Set<string>();
  const order: Omit<Ranked, "reason">[] = [];
  const recentPrimary: string[] = [];
  const draw = random(options.seed);

  const explorePool = confident
    ? scored.filter((entry) => entry.parts.quality >= 0.3 && entry.parts.topic <= 0.25 && entry.parts.relevance < 0.5)
    : [];

  const capped = (doc: Doc) => recentPrimary.slice(-config.topicWindow).filter((topic) => topic === doc.primary).length >= config.topicCap;

  const pick = (entry: { doc: Doc; score: number; parts: Parts; because: Because }, explore: boolean) => {
    taken.add(entry.doc.item.id);
    order.push({ ...entry, explore });
    recentPrimary.push(entry.doc.primary);
    candidates.forEach((candidate, index) => {
      if (taken.has(candidate.doc.item.id)) return;
      nearest[index] = Math.max(nearest[index] ?? 0, cosine(candidate.doc.vec, entry.doc.vec));
    });
  };

  // Only use the ranked, filtered pool. Never bring an excluded story back for variety.
  // Rotate publications as well as fields, since papers from one preprint site can
  // carry hundreds of different topic tags while still covering the same subject.
  const recentFields = new Set<string>();
  const publishers = new Set<string>();
  const field = (doc: Doc) => doc.item.origin.provider === "alphaxiv" ? "alphaXiv"
    : doc.item.topics[0] || doc.item.origin.label;
  const publication = (doc: Doc) => doc.item.publisher || doc.item.origin.label;
  const mix = options.depth === "deep"
    ? ["openalex", "best", "rss", "openalex", "best", "openalex"]
    : options.depth === "quick"
      ? ["rss", "openalex", "best", "rss", "newsletter", "best"]
      : ["rss", "openalex", "best", "newsletter", "openalex", "best"];
  const discovery = options.mixFields ? scored.filter(({doc,parts}) =>
    doc.item.summary.length >= 40 && !parts.repeat && !seen[doc.item.id]
  ) : [];
  const sources = new Set(discovery.map(({ doc }) => doc.item.origin.provider));
  function fieldSlot(position: number) {
    if (confident) return position % 3 === 1 ? mix[Math.floor(position / 3) % mix.length] : "best";
    if (!sources.has("rss")) return position % 2 === 0 ? "openalex" : "best";
    if (!sources.has("openalex") && !sources.has("alphaxiv")) return "rss";
    return mix[position % mix.length];
  }
  const refreshFields = () => {
    recentFields.clear();
    publishers.clear();
    for (const row of order.slice(-10)) {
      recentFields.add(field(row.doc));
      publishers.add(publication(row.doc));
    }
  };

  while (order.length < options.count) {
    const position = order.length;
    // Give one unseen post from someone the reader follows a place near the top.
    // The scored pool already excludes hidden posts, muted topics and other filters.
    if (position === 2 && !order.some((entry) => entry.because.friends.length)) {
      const liked = scored.find((entry) =>
        entry.because.friends.length && !seen[entry.doc.item.id] && !justSeen.has(entry.doc.item.id)
        && !taken.has(entry.doc.item.id) && !capped(entry.doc)
      );
      if (liked) {
        pick(liked, false);
        continue;
      }
    }
    // Leave most of a personalized feed to the reader's own interests.
    const slot = fieldSlot(position);
    if (discovery.length && slot !== "best") {
      refreshFields();
      const next = discovery.find(({doc}) =>
        (doc.item.origin.provider === slot || doc.item.sourceType === slot) &&
        !taken.has(doc.item.id) && !recentFields.has(field(doc)) && !publishers.has(publication(doc))
      );
      if (next) {
        pick(next, false);
        continue;
      }
    }
    const exploreSlot =
      confident && position >= config.explorationFirst && (position + 1) % config.explorationEvery === 0;
    if (exploreSlot) {
      const open = explorePool.filter((entry) => !taken.has(entry.doc.item.id) && !capped(entry.doc));
      if (open.length > 0) {
        const weightsOf = open.map((entry) => entry.parts.quality * (0.5 + entry.parts.novelty));
        let ticket = draw() * weightsOf.reduce((sum, value) => sum + value, 0);
        let chosen = open[open.length - 1]!;
        for (let index = 0; index < open.length; index += 1) {
          ticket -= weightsOf[index]!;
          if (ticket <= 0) {
            chosen = open[index]!;
            break;
          }
        }
        pick(chosen, true);
        continue;
      }
    }
    let bestIndex = -1;
    let bestValue = -Infinity;
    let fallbackIndex = -1;
    let fallbackValue = -Infinity;
    candidates.forEach((candidate, index) => {
      if (taken.has(candidate.doc.item.id)) return;
      const value = config.mmrLambda * (normal[index] ?? 0) - (1 - config.mmrLambda) * (nearest[index] ?? 0);
      if (value > fallbackValue) {
        fallbackValue = value;
        fallbackIndex = index;
      }
      if (!capped(candidate.doc) && value > bestValue) {
        bestValue = value;
        bestIndex = index;
      }
    });
    const chosenIndex = bestIndex >= 0 ? bestIndex : fallbackIndex;
    if (chosenIndex < 0) break;
    pick(candidates[chosenIndex]!, false);
  }

  return order.map((entry) => ({ ...entry, reason: explain(entry, profile, confident, index) }));
}

export function rankItems(items: FeedItem[], profile: Profile, options: RecommendOptions): Ranked[] {
  return recommend(buildIndex(items), profile, options);
}
