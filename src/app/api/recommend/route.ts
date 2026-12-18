import { NextResponse, type NextRequest } from "next/server";
import { levels } from "@/lib/depth";
import { z } from "zod";
import { getRankedPage } from "@/lib/feed/catalog";
import { SOURCE_TYPES } from "@/lib/feed/types";
import { DAY_MS } from "@/lib/reco/config";
import { parseProfile } from "@/lib/reco/profile";
import { socialSchema } from "@/lib/reco/social";

export const dynamic = "force-dynamic";

const MAX_BODY = 64_000;

const bodySchema = z.object({
  profile: z.unknown(),
  depth: z.enum(levels).default("standard"),
  cursor: z.number().int().min(0).max(300).default(0),
  limit: z.number().int().min(1).max(20).default(6),
  day: z.number().int(),
  social: socialSchema,
  seen: z
    .record(z.string().max(200), z.number().int().min(1).max(100))
    .refine((value) => Object.keys(value).length <= 200)
    .default({}),
  filter: z
    .object({
      sourceTypes: z.array(z.enum(SOURCE_TYPES)).max(SOURCE_TYPES.length).default([]),
      videoOnly: z.boolean().default(false),
      topic: z.string().trim().min(1).max(100).nullable().default(null),
    })
    .default({ sourceTypes: [], videoOnly: false, topic: null }),
});

export async function POST(request: NextRequest) {
  const text = await request.text();
  if (text.length > MAX_BODY) return NextResponse.json({ error: "Request too large" }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Body must be JSON" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { cursor, limit, day, filter } = parsed.data;
  const today = Math.floor(Date.now() / DAY_MS);
  if (Math.abs(day - today) > 2) return NextResponse.json({ error: "Invalid day" }, { status: 400 });
  try {
    const page = await getRankedPage(
      parseProfile(parsed.data.profile),
      cursor,
      limit,
      { ...filter, similarTo: null },
      day,
      day * DAY_MS,
      parsed.data.social,
      parsed.data.seen,
      parsed.data.depth,
    );
    return NextResponse.json(page, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error(`[api/recommend] ${error instanceof Error ? error.message : String(error)}`);
    return NextResponse.json({ error: "Could not build your feed" }, { status: 502 });
  }
}
