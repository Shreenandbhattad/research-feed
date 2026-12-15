import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Desktop } from "@/components/desktop/Desktop";
import { EpisodeView } from "@/components/seasons/EpisodeView";
import { findSeason, itemFor, SEASONS } from "@/lib/seasons";

type Props = { params: Promise<{ slug: string; episode: string }> };

export function generateStaticParams() {
  return SEASONS.flatMap((season) => season.episodes.map((episode) => ({ slug: season.slug, episode: episode.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { episode } = await params;
  return { title: itemFor(episode)?.title ?? "Episode" };
}

export default async function EpisodePage({ params }: Props) {
  const { slug, episode } = await params;
  const season = findSeason(slug);
  if (!season || !season.episodes.some((entry) => entry.slug === episode)) notFound();
  return (
    <Desktop title="Episode" active="home" closeHref={`/season/${slug}`}>
      <EpisodeView key={episode} season={season} slug={episode} />
    </Desktop>
  );
}
