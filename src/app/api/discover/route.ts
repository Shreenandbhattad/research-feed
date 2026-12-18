import { getCatalogIndex } from "@/lib/feed/catalog";
import { discover } from "@/lib/reco/discover";
import { z } from "zod";

const request = z
  .object({
    q: z.string().trim().min(2).max(100).optional(),
    from: z.string().trim().min(1).max(300).optional(),
    cursor: z.coerce.number().int().min(0).max(300).default(0),
    level: z.enum(["standard", "deep", "quick"]).default("standard"),
    sort: z.enum(["recent", "relevant"]).default("relevant"),
  })
  .strict()
  .refine((p) => !!p.q !== !!p.from);

export async function GET(req: Request) {
  const parsed = request.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return Response.json({ error: "Invalid search" }, { status: 400 });
  const { q, from, cursor, level, sort } = parsed.data;
  const index = await getCatalogIndex();
  if (!index) return Response.json({ error: "Sources unavailable" }, { status: 503 });
  const matches = discover(index, q ?? "", from ?? "", level, sort === "recent");
  const end = cursor + 6;
  return Response.json(
    { items: matches.slice(cursor, end), total: matches.length, next: end < matches.length ? end : null },
    { headers: { "Cache-Control": "private, max-age=60, stale-while-revalidate=120" } },
  );
}
