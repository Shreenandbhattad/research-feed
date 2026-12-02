import { z } from "zod";
import { stripTags } from "../alphaxiv/html";
import type { Author, FeedItem, SourceStatus } from "../feed/types";
import { toPlainText } from "../format";
import type { Field } from "./fields";

const API = "https://api.openalex.org/works";
const ID_PREFIX = "https://openalex.org/";
const MAX_ABSTRACT_WORDS = 1500;
const MAX_AUTHORS = 20;
const DAY_MS = 86_400_000;

export const WORK_FIELDS = [
  "id",
  "doi",
  "title",
  "publication_date",
  "type",
  "authorships",
  "primary_location",
  "primary_topic",
  "abstract_inverted_index",
  "cited_by_count",
].join(",");

const nullableString = z.string().nullish().catch(null);

const authorshipSchema = z
  .object({
    author: z.object({ display_name: nullableString, orcid: nullableString }).passthrough(),
    institutions: z.array(z.object({ display_name: nullableString }).passthrough()).nullish().catch(null),
  })
  .passthrough();

const workSchema = z
  .object({
    id: z.string().regex(/^https:\/\/openalex\.org\/W\d+$/),
    doi: nullableString,
    title: z.string().min(1),
    publication_date: nullableString,
    type: nullableString,
    authorships: z.array(authorshipSchema).nullish().catch(null),
    primary_location: z
      .object({
        landing_page_url: nullableString,
        source: z.object({ display_name: nullableString, type: nullableString }).passthrough().nullish().catch(null),
      })
      .passthrough()
      .nullish()
      .catch(null),
    primary_topic: z.object({ display_name: nullableString }).passthrough().nullish().catch(null),
    abstract_inverted_index: z.record(z.string(), z.array(z.number().int().nonnegative())).nullish().catch(null),
    cited_by_count: z.number().int().nonnegative().nullish().catch(null),
  })
  .passthrough();

export type OpenAlexWork = z.infer<typeof workSchema>;

export type WorksQuery = {
  perField: number;
  days: number;
  apiKey: string | undefined;
  today: Date;
};

export function buildWorksUrl(field: Field, query: WorksQuery): string {
  const from = new Date(query.today.getTime() - query.days * DAY_MS).toISOString().slice(0, 10);
  const filter = [
    field.filter,
    "primary_location.source.is_core:true",
    `from_publication_date:${from}`,
    "has_abstract:true",
    "is_retracted:false",
    "language:en",
    "type:article|preprint|review",
  ].join(",");
  const params = new URLSearchParams({
    filter,
    sort: "cited_by_count:desc",
    "per-page": String(query.perField),
    select: WORK_FIELDS,
  });
  if (query.apiKey) params.set("api_key", query.apiKey);
  return `${API}?${params.toString()}`;
}

export function parseWorksResponse(body: unknown): OpenAlexWork[] | null {
  if (!body || typeof body !== "object") return null;
  const results = (body as Record<string, unknown>).results;
  if (!Array.isArray(results)) return null;
  const works: OpenAlexWork[] = [];
  for (const entry of results) {
    const parsed = workSchema.safeParse(entry);
    if (parsed.success) works.push(parsed.data);
  }
  return works;
}

export function reconstructAbstract(index: Record<string, number[]> | null | undefined): string {
  if (!index) return "";
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const position of positions) {
      if (position < MAX_ABSTRACT_WORDS) words[position] = word;
    }
  }
  return words.filter((word) => word !== undefined).join(" ");
}

function httpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function statusOf(work: OpenAlexWork): SourceStatus {
  const sourceType = work.primary_location?.source?.type;
  if (work.type === "preprint" || sourceType === "repository") return "preprint";
  if (sourceType === "journal") return "peer-reviewed";
  return "unknown";
}

function authorsOf(work: OpenAlexWork): Author[] {
  const authors: Author[] = [];
  for (const authorship of work.authorships ?? []) {
    const name = authorship.author.display_name;
    if (!name) continue;
    authors.push({
      name,
      profileUrl: httpUrl(authorship.author.orcid),
      affiliation: authorship.institutions?.[0]?.display_name ?? null,
    });
    if (authors.length === MAX_AUTHORS) break;
  }
  return authors;
}

export function pastDate(value: string | null | undefined, now = Date.now()): string | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) || time > now + DAY_MS ? null : value;
}

export function workToItem(work: OpenAlexWork, field: Field, rank: number): FeedItem {
  const topic = work.primary_topic?.display_name;
  return {
    id: `openalex:${work.id.slice(ID_PREFIX.length)}`,
    sourceType: "paper",
    sourceStatus: statusOf(work),
    title: toPlainText(stripTags(work.title)),
    summary: toPlainText(stripTags(reconstructAbstract(work.abstract_inverted_index))),
    authors: authorsOf(work),
    publisher: work.primary_location?.source?.display_name ?? null,
    publishedAt: pastDate(work.publication_date),
    canonicalUrl: httpUrl(work.doi) ?? httpUrl(work.primary_location?.landing_page_url) ?? work.id,
    topics: topic && topic !== field.label ? [field.label, topic] : [field.label],
    entities: [],
    thumbnailUrl: null,
    explainer: null,
    storyIds: [],
    whyRecommended: `#${rank} in new ${field.label} research`,
    citations: work.cited_by_count ?? null,
    origin: { provider: "openalex", label: field.label, rank },
    community: null,
  };
}
