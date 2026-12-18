import type { NextRequest } from "next/server";
import { getCatalogIndex } from "@/lib/feed/catalog";
import { featureFor, productionList } from "@/lib/feed/opening";
import { researchTrail } from "@/lib/reco/trails";

// The scheduled worker uses the same public catalog and reasons as /trail.
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  if (!id || id.length > 300) return Response.json({ error: "Invalid post ID" }, { status: 400 });
  const index = await getCatalogIndex();
  if (!index) return Response.json({ error: "Catalog unavailable" }, { status: 503 });
  if (id === "opening") {
    const items = productionList(index.docs.map(doc => doc.item)).map(({ id, title, canonicalUrl }) =>
      ({ id, title, canonicalUrl, hook: featureFor(id)?.hook }));
    return Response.json({ items }, { headers: { "Cache-Control": "public, s-maxage=300" } });
  }
  const root = index.byId.get(id);
  if (!root) return Response.json({ error: "Post unavailable" }, { status: 404 });
  const { Papers, Articles } = researchTrail(index, root, []);
  const items = Articles.flatMap((item, i) => [item, ...Papers.slice(i, i + 1)]).concat(Papers.slice(Articles.length));
  return Response.json({ items: items.map(({ id, title, canonicalUrl }) => ({ id, title, canonicalUrl })) },
    { headers: { "Cache-Control": "public, s-maxage=300" } });
}
