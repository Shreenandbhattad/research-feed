import type { FeedItem } from "../feed/types";
import { SANDBOX_ITEMS } from "../sandbox/items";
import modelSize from "./model-size.json";

export type EdgeKind = "extension" | "dispute" | "replication" | "failed-replication" | "collision";

export type Checked = { quote: string; section: string | null };

export type Episode = {
  slug: string;
  short: string;
  year: number;
  prediction: { question: string; options: string[]; answer: number } & Checked;
  limits: Checked;
  recall?: { prompt: string; answer: string; from: string } & Checked;
  figure?: { src: string; caption: string };
};

export type Edge = { from: string; to: string; kind: EdgeKind; headline: string; label: string } & Checked;

export type Season = {
  slug: string;
  title: string;
  arc: EdgeKind;
  blurb: string;
  editor: { name: string; role: string };
  episodes: Episode[];
  edges: Edge[];
  claims: number;
};

export const SEASONS: Season[] = [modelSize as Season];

export const KIND_LABELS: Record<EdgeKind, string> = {
  extension: "Extension",
  dispute: "Dispute",
  replication: "Replication",
  "failed-replication": "Failed replication",
  collision: "Fields collide",
};

export function findSeason(slug: string): Season | undefined {
  return SEASONS.find((season) => season.slug === slug);
}

export function itemFor(slug: string): FeedItem | undefined {
  return SANDBOX_ITEMS.find((item) => item.id === `sandbox:${slug}`);
}

export function edgeAfter(season: Season, slug: string): Edge | undefined {
  return season.edges.find((edge) => edge.from === slug);
}

export function tidyQuote(text: string): string {
  return text.replace(/\s+([.,;:)\]])/g, "$1").replace(/([([])\s+/g, "$1");
}

export function byline(item: FeedItem | undefined): string {
  if (!item) return "";
  const names = item.authors.map((author) => author.name.split(" ").pop() ?? author.name);
  const who = names.length > 2 ? `${names[0]} et al.` : names.join(" and ");
  const year = (item.publishedAt ?? "").slice(0, 4);
  const venue = item.publisher ?? "";
  return `${who}, ${venue.includes(year) ? venue : `${venue} ${year}`.trim()}`;
}
