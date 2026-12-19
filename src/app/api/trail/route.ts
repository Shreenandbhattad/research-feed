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
    const posts = index.docs.map((doc) => doc.item);
    const articles = productionList(posts);
    const papers = posts.filter(
      (p) =>
        !p.explainer &&
        p.sourceType === "paper" &&
        /^https:\/\/arxiv\.org\/abs\/\d{4}\.\d{4,5}(v\d+)?$/i.test(p.canonicalUrl),
    );
    const day = Math.floor(Date.now() / 86400000);
    const picks = articles.filter((a) => featureFor(a.id));
    const rest = articles.slice(picks.length);
    // Rotate the first publisher daily, since the scheduler can have just one slot.
    const offset = day % Math.min(rest.length || 1, new Set(rest.map((i) => i.publisher)).size || 1);
    const queue = [...rest.slice(offset), ...rest.slice(0, offset)];
    for (let i = 0; i < Math.min(24, papers.length); i++) {
      queue.splice(i * 4 + (day % 4), 0, papers[(day + i) % papers.length]!);
    }
    const lead = day % Math.max(1,picks.length);
    const items = [...picks.slice(lead), ...picks.slice(0,lead), ...queue]
      .slice(0, 120)
      .map(({ id, title, canonicalUrl }) => ({ id, title, canonicalUrl, hook: featureFor(id)?.hook }));
    return Response.json({ items }, { headers: { "Cache-Control": "public, s-maxage=300" } });
  }
  const root = index.byId.get(id);
  if (!root) return Response.json({ error: "Post unavailable" }, { status: 404 });
  const { Papers, Articles } = researchTrail(index, root, []);
  const items = Articles.flatMap((item, i) => [item, ...Papers.slice(i, i + 1)]).concat(
    Papers.slice(Articles.length),
  );
  return Response.json(
    { items: items.map(({ id, title, canonicalUrl }) => ({ id, title, canonicalUrl })) },
    { headers: { "Cache-Control": "public, s-maxage=300" } },
  );
}
