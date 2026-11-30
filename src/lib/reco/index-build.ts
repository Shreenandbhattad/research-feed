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

  return { docs, byId: new Map(docs.map((doc) => [doc.item.id, doc])), idf, maxIdf, cohortScale };
}
