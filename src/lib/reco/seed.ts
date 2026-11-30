import "server-only";
import { z } from "zod";
import { TtlCache } from "../alphaxiv/cache";
import { getConfig } from "../config";
import { toPlainText } from "../format";
import { reconstructAbstract } from "../openalex/works";
import { openAlexPath, parseSeedQuery } from "./identify";
import type { Index } from "./index-build";
import { cosine, termWeights, unit } from "./text";

export type SeedCandidate = {
  id: string;
  title: string;
  summary: string;
  topics: string[];
  authors: string[];
  venue: string | null;
  year: number | null;
  source: "catalog" | "openalex";
};

const API = "https://api.openalex.org/";
const SELECT = "id,title,publication_year,primary_topic,authorships,abstract_inverted_index,primary_location";
const TIMEOUT_MS = 5000;
const cache = new TtlCache<SeedCandidate[]>(10 * 60_000, 300);

const workSchema = z
  .object({
    id: z.string(),
    title: z.string().nullish(),
    publication_year: z.number().nullish(),
    primary_topic: z
      .object({
        display_name: z.string().nullish(),
        field: z.object({ display_name: z.string().nullish() }).nullish(),
        subfield: z.object({ display_name: z.string().nullish() }).nullish(),
      })
      .nullish(),
    authorships: z.array(z.object({ author: z.object({ display_name: z.string().nullish() }) })).nullish(),
    abstract_inverted_index: z.record(z.string(), z.array(z.number())).nullish(),
    primary_location: z.object({ source: z.object({ display_name: z.string().nullish() }).nullish() }).nullish(),
  })
  .passthrough();

function toCandidate(raw: unknown): SeedCandidate | null {
  const parsed = workSchema.safeParse(raw);
  if (!parsed.success || !parsed.data.title) return null;
  const work = parsed.data;
  const topic = work.primary_topic;
  const topics = [topic?.field?.display_name, topic?.subfield?.display_name, topic?.display_name].filter(
    (value): value is string => Boolean(value),
  );
  return {
    id: `openalex:${work.id.replace("https://openalex.org/", "")}`,
    title: toPlainText(work.title ?? ""),
    summary: toPlainText(reconstructAbstract(work.abstract_inverted_index ?? null)).slice(0, 1500),
    topics,
    authors: (work.authorships ?? []).map((entry) => entry.author.display_name ?? "").filter(Boolean).slice(0, 5),
    venue: work.primary_location?.source?.display_name ?? null,
    year: work.publication_year ?? null,
    source: "openalex",
  };
}

async function openAlex(path: string, params: Record<string, string> = {}): Promise<unknown> {
  const search = new URLSearchParams({ select: SELECT, ...params });
  const key = getConfig().openAlex.apiKey;
  if (key) search.set("api_key", key);
  const response = await fetch(`${API}${path}?${search.toString()}`, {
    headers: { Accept: "application/json", "User-Agent": "research-feed" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) return null;
  return response.json();
}

function fromCatalog(index: Index, text: string): SeedCandidate[] {
  const query = unit(termWeights(text, ""));
  if (query.size === 0) return [];
  const lower = text.toLowerCase();
  return index.docs
    .map((doc) => ({ doc, score: cosine(query, doc.vec) + (doc.item.title.toLowerCase().includes(lower) ? 1 : 0) }))
    .filter((entry) => entry.score > 0.12)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ doc }) => ({
      id: doc.item.id,
      title: doc.item.title,
      summary: doc.item.summary.slice(0, 1500),
      topics: doc.item.topics,
      authors: doc.item.authors.map((author) => author.name).slice(0, 5),
      venue: doc.item.publisher,
      year: doc.at ? new Date(doc.at).getUTCFullYear() : null,
      source: "catalog" as const,
    }));
}

export async function searchSeeds(raw: string, index: Index | null): Promise<SeedCandidate[]> {
  const query = parseSeedQuery(raw);
  if (!query) return [];
  return cache.get(`${query.kind}:${query.value.toLowerCase()}`, async () => {
    const path = openAlexPath(query);
    if (path) {
      const found = toCandidate(await openAlex(path).catch(() => null));
      return found ? [found] : [];
    }
    const local = index ? fromCatalog(index, query.value) : [];
    const body = (await openAlex("works", { search: query.value, "per-page": "6" }).catch(() => null)) as {
      results?: unknown[];
    } | null;
    const remote = (body?.results ?? []).map(toCandidate).filter((entry): entry is SeedCandidate => entry !== null);
    const seen = new Set(local.map((entry) => entry.title.toLowerCase()));
    return [...local, ...remote.filter((entry) => !seen.has(entry.title.toLowerCase()))].slice(0, 8);
  });
}
