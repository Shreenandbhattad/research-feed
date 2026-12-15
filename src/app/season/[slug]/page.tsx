import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Desktop } from "@/components/desktop/Desktop";
import { SeasonView } from "@/components/seasons/SeasonView";
import { findSeason, SEASONS } from "@/lib/seasons";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return SEASONS.map((season) => ({ slug: season.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const season = findSeason((await params).slug);
  return { title: season ? season.title : "Season" };
}

export default async function SeasonPage({ params }: Props) {
  const season = findSeason((await params).slug);
  if (!season) notFound();
  return (
    <Desktop title="Season" active="home" closeHref="/">
      <SeasonView season={season} />
    </Desktop>
  );
}
