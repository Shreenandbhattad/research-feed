import { NextResponse, type NextRequest } from "next/server";
import { getCatalogIndex } from "@/lib/feed/catalog";
import { searchSeeds } from "@/lib/reco/seed";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (query.length < 3 || query.length > 300) return NextResponse.json({ results: [] });
  try {
    const results = await searchSeeds(query, await getCatalogIndex());
    return NextResponse.json({ results }, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
