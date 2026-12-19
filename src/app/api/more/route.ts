import { z } from "zod";
import { TtlCache } from "@/lib/alphaxiv/cache";
import { buildFeedUrl, feedPaperToItem, parseFeedResponse } from "@/lib/alphaxiv/feed-api";
import { fetchJson } from "@/lib/alphaxiv/http";
import { getConfig } from "@/lib/config";
import { archive } from "@/lib/feed/reading";
import type { FeedItem } from "@/lib/feed/types";
import { WORK_FIELDS, parseWorksResponse, workToItem } from "@/lib/openalex/works";

type Page = { items: FeedItem[]; next: string | null };
const pages = new TtlCache<Page>(600_000, 80);
const options = { timeoutMs: 8500, revalidateSeconds: null, retries: 0 };
const schema = z
  .object({
    kind: z.enum(["paper", "video", "article", "newsletter", "all"]),
    q: z.string().trim().max(100).default(""),
    cursor: z.string().min(1).max(1500).optional(),
    recent: z.enum(["0", "1"]).default("0"),
  })
  .strict()
  .refine(
    ({ kind, cursor }) =>
      !cursor || (kind === "paper" ? /^[a-zA-Z0-9+/=_-]+$/.test(cursor) : /^\d{1,7}$/.test(cursor)),
  );

async function works(q: string, cursor: string, recent: boolean): Promise<Page> {
  const search = q.replace(/[^\p{L}\p{N} -]/gu, " ").trim();
  if (q && !search) return { items: [], next: null };
  const today = new Date().toISOString().slice(0, 10);
  const params = new URLSearchParams({
    filter:
      "has_abstract:true,is_retracted:false,language:en,type:article|preprint|review,to_publication_date:" +
      today,
    "per-page": "20",
    select: WORK_FIELDS,
  });
  if (search) params.set("search", search);
  if (recent || !search) params.set("sort", "publication_date:desc");
  const { apiKey } = getConfig().openAlex;
  // OpenAlex requires a key to follow its opaque cursor. Public installations
  // can still page through the first 10,000 matches using numbered pages.
  const page = cursor === "*" ? 1 : Number(cursor);
  if (apiKey) {
    params.set("api_key", apiKey);
    params.set("cursor", cursor);
  } else {
    if (!Number.isInteger(page) || page < 1 || page > 500) throw new Error("Bad page");
    params.set("page", String(page));
  }
  const body = await fetchJson("https://api.openalex.org/works?" + params, options);
  const rows = parseWorksResponse(body);
  const meta = z
    .object({ meta: z.object({ next_cursor: z.string().nullish(), count: z.number().optional() }) })
    .safeParse(body);
  if (!rows || !meta.success) throw new Error("Invalid works response");
  const next = apiKey
    ? meta.data.meta.next_cursor
    : page < 500 && page * 20 < (meta.data.meta.count ?? 0)
      ? String(page + 1)
      : null;
  const items = rows
    .map((row, i) => {
      const label = row.primary_topic?.display_name || "Research";
      const item = workToItem(row, { label, key: "research", filter: "" }, i + 1);
      return { ...item, whyRecommended: null, origin: { ...item.origin, rank: null } };
    })
    .filter((item) => item.title && item.summary);
  return { items, next: next && next !== cursor && rows.length ? next : null };
}

async function videos(page: number): Promise<Page> {
  const config = getConfig();
  const list = { sort: "Hot", interval: "All time", label: "Hot" };
  const url = buildFeedUrl(config.apiUrl, list, page, config.pageSize);
  const rows = parseFeedResponse(await fetchJson(url, options));
  if (!rows) throw new Error("Invalid feed response");
  const items = rows.flatMap((paper, i) => {
    if (!paper.video_explainer) return [];
    const item = feedPaperToItem(paper, list, page * config.pageSize + i + 1, config.baseUrl);
    return item.explainer ? [item] : [];
  });
  return { items, next: rows.length === config.pageSize ? String(page + 1) : null };
}

export async function GET(req: Request) {
  const parsed = schema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return Response.json({ error: "Invalid source page" }, { status: 400 });
  const { kind, q, cursor, recent } = parsed.data;
  try {
    const page = await pages.get(JSON.stringify(parsed.data), () => {
      if (kind === "paper") return works(q, cursor ?? "*", recent === "1");
      if (kind === "video") return pages.get("videos/" + (cursor ?? "0"), () => videos(Number(cursor ?? 0)));
      return archive(Number(cursor ?? 0), kind, q);
    });
    return Response.json(page, { headers: { "Cache-Control": "private, max-age=120" } });
  } catch {
    return Response.json({ error: "Source unavailable" }, { status: 503 });
  }
}
