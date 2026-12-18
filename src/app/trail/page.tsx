import Link from "next/link";
import { Desktop } from "@/components/desktop/Desktop";
import { TrailView } from "@/components/feed/TrailView";
import { getCatalogIndex } from "@/lib/feed/catalog";
import { researchTrail } from "@/lib/reco/trails";

export const dynamic = "force-dynamic";
export const metadata = { title: "Research trail" };

export default async function TrailPage({ searchParams }: {
  searchParams: Promise<{ id?: string; via?: string | string[] }>;
}) {
  const { id, via } = await searchParams;
  const index = await getCatalogIndex();
  const root = index && typeof id === "string" && id.length <= 300 ? index.byId.get(id) : null;
  const history = [...new Set([via ?? []].flat().slice(-6))].flatMap((key) => {
    const item = index?.byId.get(key)?.item;
    return item && key !== id ? [{ id: key, title: item.title }] : [];
  });
  return (
    <Desktop title="Research trail" active="home" closeHref={root?.item.explainer ? "/reels?start=" + encodeURIComponent(root.item.id) : "/"}>
      {index && root ? (
        <TrailView key={root.item.id} root={root.item} history={history}
          trail={researchTrail(index, root, history.map((item) => item.id))} />
      ) : (
        <div className="p-5">
          <p className="mb-4">{index ? "This post has left the current catalog." : "The catalog is temporarily unavailable."}</p>
          <Link href="/" className="mac-btn">Back to feed</Link>
        </div>
      )}
    </Desktop>
  );
}
