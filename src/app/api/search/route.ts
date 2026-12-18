import { NextResponse, type NextRequest } from "next/server";
import { getCatalogIndex } from "@/lib/feed/catalog";
import { searchCatalog } from "@/lib/reco/search";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (query.length < 2 || query.length > 200) return NextResponse.json({ results: [] });
  try {
    const index = await getCatalogIndex();
    const results = index ? searchCatalog(index, query) : [];
    return NextResponse.json({ results }, { headers: { "Cache-Control": "private, max-age=120" } });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
