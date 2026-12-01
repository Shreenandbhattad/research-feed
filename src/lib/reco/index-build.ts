import type { FeedItem } from "../feed/types";
import { termWeights, unit } from "./text";

export type Doc = {
  item: FeedItem;
  vec: Map<string, number>;
  topics: string[];
  primary: string;
  authors: string[];
  at: number | null;
  metric: number | null;
  cohort: string;
};

export type Index = {
  docs: Doc[];
  byId: Map<string, Doc>;
  idf: Map<string, number>;
  maxIdf: number;
  cohortScale: Map<string, number>;
  coauthors: Map<string, Map<string, number>>;
  topicLinks: Map<string, Map<string, number>>;
  names: Map<string, string>;
};

function metricOf(item: FeedItem): number | null {
  if (typeof item.citations === "number") return item.citations;
  const community = item.community;
  if (community && (community.likes !== null || community.views !== null)) {
    return (community.likes ?? 0) * 8 + (community.views ?? 0) / 40 + (community.comments ?? 0) * 4;
  }
  return null;
}

function percentile(values: number[], fraction: number): number {
  if (values.length === 0) return 1;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(fraction * sorted.length))] ?? 1;
}

const NETWORK_AUTHORS = 12;

function link(graph: Map<string, Map<string, number>>, a: string, b: string, amount: number) {
  const row = graph.get(a) ?? new Map<string, number>();
  row.set(b, (row.get(b) ?? 0) + amount);
  graph.set(a, row);
}

export function coauthorGraph(docs: Pick<Doc, "authors">[]): Map<string, Map<string, number>> {
  const graph = new Map<string, Map<string, number>>();
  for (const doc of docs) {
    const people = [...new Set(doc.authors)].slice(0, NETWORK_AUTHORS);
    for (const a of people) for (const b of people) if (a !== b) link(graph, a, b, 1);
  }
  return graph;
}

export function topicGraph(docs: Pick<Doc, "topics">[]): Map<string, Map<string, number>> {
  const counts = new Map<string, number>();
  const pairs = new Map<string, Map<string, number>>();
  for (const doc of docs) {
    const topics = [...new Set(doc.topics)];
    for (const topic of topics) counts.set(topic, (counts.get(topic) ?? 0) + 1);
    for (const a of topics) for (const b of topics) if (a !== b) link(pairs, a, b, 1);
  }
  const graph = new Map<string, Map<string, number>>();
  for (const [a, row] of pairs) {
    const scaled = new Map<string, number>();
    for (const [b, together] of row) {
      const strength = together / Math.sqrt((counts.get(a) ?? 1) * (counts.get(b) ?? 1));
      if (together >= 2 && strength >= 0.15) scaled.set(b, Math.min(1, strength));
    }
    if (scaled.size > 0) graph.set(a, scaled);
  }
  return graph;
}

export function buildIndex(items: FeedItem[]): Index {
  const tfs = items.map((item) => termWeights(item.title, item.summary));
  const df = new Map<string, number>();
  for (const tf of tfs) for (const term of tf.keys()) df.set(term, (df.get(term) ?? 0) + 1);
  const total = items.length;
  const idf = new Map<string, number>();
  let maxIdf = 1;
  for (const [term, count] of df) {
    const value = Math.log((total + 1) / (count + 1)) + 1;
    idf.set(term, value);
    if (value > maxIdf) maxIdf = value;
  }

  const docs: Doc[] = items.map((item, index) => {
    const weighted = new Map<string, number>();
    for (const [term, weight] of tfs[index] ?? []) weighted.set(term, weight * (idf.get(term) ?? maxIdf));
    const time = item.publishedAt ? Date.parse(item.publishedAt) : Number.NaN;
    return {
      item,
      vec: unit(weighted),
      topics: item.topics,
      primary: item.topics[0] ?? item.origin.label,
      authors: item.authors.map((author) => author.name.toLowerCase()),
      at: Number.isNaN(time) ? null : time,
      metric: metricOf(item),
      cohort: `${item.origin.provider}:${item.origin.label}`,
    };
  });

  const byCohort = new Map<string, number[]>();
  for (const doc of docs) {
    if (doc.metric === null) continue;
    const list = byCohort.get(doc.cohort) ?? [];
    list.push(Math.log1p(doc.metric));
    byCohort.set(doc.cohort, list);
  }
  const cohortScale = new Map<string, number>();
  for (const [cohort, values] of byCohort) cohortScale.set(cohort, Math.max(0.5, percentile(values, 0.9)));

  return {
    docs,
    byId: new Map(docs.map((doc) => [doc.item.id, doc])),
    idf,
    maxIdf,
    cohortScale,
    coauthors: coauthorGraph(docs),
    topicLinks: topicGraph(docs),
    names: new Map(items.flatMap((item) => item.authors.map((author) => [author.name.toLowerCase(), author.name] as const))),
  };
}
