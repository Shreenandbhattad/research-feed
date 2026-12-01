import "server-only";
import { z } from "zod";
import { fetchJson } from "../alphaxiv/http";
import { getConfig } from "../config";
import { getCatalogIndex } from "../feed/catalog";
import type { FeedItem } from "../feed/types";
import { SANDBOX_ITEMS } from "../sandbox/items";
import { parseWorksResponse, workToItem, WORK_FIELDS, type OpenAlexWork } from "./works";

const AUTHORS_API = "https://api.openalex.org/authors";
const WORKS_API = "https://api.openalex.org/works";
const REVALIDATE_SECONDS = 86_400;
const MAX_COLLABORATORS = 16;

const authorSchema = z
  .object({
    id: z.string().regex(/^https:\/\/openalex\.org\/A\d+$/),
    display_name: z.string().min(1),
    orcid: z.string().nullish().catch(null),
    works_count: z.number().int().nonnegative().nullish().catch(null),
    cited_by_count: z.number().int().nonnegative().nullish().catch(null),
    summary_stats: z.object({ h_index: z.number().nullish().catch(null) }).passthrough().nullish().catch(null),
    last_known_institutions: z.array(z.object({ display_name: z.string().nullish() }).passthrough()).nullish().catch(null),
    topics: z.array(z.object({ display_name: z.string(), count: z.number().nullish() }).passthrough()).nullish().catch(null),
  })
  .passthrough();

export type Collaborator = { name: string; papers: number };

export type AuthorPage = {
  name: string;
  openAlexUrl: string | null;
  orcid: string | null;
  institution: string | null;
  works: number | null;
  citations: number | null;
  hIndex: number | null;
  topics: string[];
  recent: FeedItem[];
  cited: FeedItem[];
  collaborators: Collaborator[];
  videos: FeedItem[];
  inFeed: FeedItem[];
};

export function normalName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function withKey(params: URLSearchParams): string {
  const key = getConfig().openAlex.apiKey;
  if (key) params.set("api_key", key);
  return params.toString();
}

async function findAuthor(name: string): Promise<z.infer<typeof authorSchema> | null> {
  const params = new URLSearchParams({ search: name, "per-page": "8" });
  const body = await fetchJson(`${AUTHORS_API}?${withKey(params)}`, { revalidateSeconds: REVALIDATE_SECONDS, timeoutMs: 12_000 });
  const results = (body as { results?: unknown[] } | null)?.results;
  if (!Array.isArray(results)) return null;
  const parsed = results.map((entry) => authorSchema.safeParse(entry)).flatMap((entry) => (entry.success ? [entry.data] : []));
  const target = normalName(name);
  const exact = parsed.filter((entry) => normalName(entry.display_name) === target);
  const pool = exact.length > 0 ? exact : parsed;
  return pool.sort((a, b) => (b.works_count ?? 0) - (a.works_count ?? 0))[0] ?? null;
}

async function worksOf(authorId: string, sort: string, count: number): Promise<OpenAlexWork[]> {
  const params = new URLSearchParams({
    filter: `author.id:${authorId},is_retracted:false`,
    sort,
    "per-page": String(count),
    select: WORK_FIELDS,
  });
  const body = await fetchJson(`${WORKS_API}?${withKey(params)}`, { revalidateSeconds: REVALIDATE_SECONDS, timeoutMs: 15_000 });
  return parseWorksResponse(body) ?? [];
}

function toItem(work: OpenAlexWork, label: string): FeedItem {
  const item = workToItem(work, { key: "author", label, filter: "" }, 0);
  return { ...item, whyRecommended: null };
}

export function collaboratorsOf(works: OpenAlexWork[], authorId: string): Collaborator[] {
  const counts = new Map<string, { name: string; papers: number }>();
  for (const work of works) {
    const seen = new Set<string>();
    for (const authorship of work.authorships ?? []) {
      const person = authorship.author as { id?: unknown; display_name?: string | null };
      const name = person.display_name;
      if (!name || person.id === authorId) continue;
      const key = typeof person.id === "string" ? person.id : normalName(name);
      if (seen.has(key)) continue;
      seen.add(key);
      const entry = counts.get(key) ?? { name, papers: 0 };
      entry.papers += 1;
      counts.set(key, entry);
    }
  }
  return [...counts.values()].sort((a, b) => b.papers - a.papers || a.name.localeCompare(b.name)).slice(0, MAX_COLLABORATORS);
}

function byAuthor(items: FeedItem[], name: string): FeedItem[] {
  const target = normalName(name);
  return items.filter((item) => item.authors.some((author) => normalName(author.name) === target));
}

export async function getAuthorPage(name: string): Promise<AuthorPage | null> {
  const index = await getCatalogIndex();
  const catalog = index ? index.docs.map((doc) => doc.item) : [];
  const local = byAuthor([...SANDBOX_ITEMS, ...catalog], name);
  const videos = local.filter((item) => item.explainer);
  const inFeed = local.filter((item) => !item.explainer);

  let author: z.infer<typeof authorSchema> | null = null;
  try {
    author = await findAuthor(name);
  } catch (error) {
    console.warn(`[author] lookup failed: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!author && local.length === 0) return null;
  if (!author) {
    return {
      name,
      openAlexUrl: null,
      orcid: null,
      institution: local[0]?.authors.find((entry) => normalName(entry.name) === normalName(name))?.affiliation ?? null,
      works: null,
      citations: null,
      hIndex: null,
      topics: [...new Set(local.flatMap((item) => item.topics))].slice(0, 8),
      recent: [],
      cited: [],
      collaborators: [],
      videos,
      inFeed,
    };
  }

  const shortId = author.id.slice("https://openalex.org/".length);
  const topics = (author.topics ?? []).map((topic) => topic.display_name).slice(0, 8);
  const label = topics[0] ?? "Research";
  const [recent, cited] = await Promise.all([
    worksOf(shortId, "publication_date:desc", 12).catch(() => []),
    worksOf(shortId, "cited_by_count:desc", 12).catch(() => []),
  ]);
  const unique = new Map<string, OpenAlexWork>();
  for (const work of [...recent, ...cited]) unique.set(work.id, work);

  return {
    name: author.display_name,
    openAlexUrl: author.id,
    orcid: author.orcid ?? null,
    institution: author.last_known_institutions?.[0]?.display_name ?? null,
    works: author.works_count ?? null,
    citations: author.cited_by_count ?? null,
    hIndex: author.summary_stats?.h_index ?? null,
    topics,
    recent: recent.map((work) => toItem(work, label)),
    cited: cited.map((work) => toItem(work, label)),
    collaborators: collaboratorsOf([...unique.values()], author.id),
    videos,
    inFeed,
  };
}
