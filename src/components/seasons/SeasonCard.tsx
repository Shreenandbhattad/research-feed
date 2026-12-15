"use client";

import Link from "next/link";
import { today, useSeasonProgress } from "@/lib/client/seasons";
import { itemFor, type Season } from "@/lib/seasons";
import { currentIndex, episodeStates } from "@/lib/seasons/progress";
import { Eyebrow, KindChip } from "./Parts";

export function SeasonCard({ season }: { season: Season }) {
  const progress = useSeasonProgress(season.slug);
  const slugs = season.episodes.map((episode) => episode.slug);
  const states = episodeStates(slugs, progress, today());
  const at = currentIndex(states);
  const finished = at >= slugs.length;
  const open = !finished && states[at] === "open";
  const episode = finished ? null : season.episodes[at];
  const href = open && episode ? `/season/${season.slug}/${episode.slug}` : `/season/${season.slug}`;

  return (
    <article className="mac-card flex flex-col gap-3 bg-[#f7f4ee] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Eyebrow>Season · {slugs.length} papers</Eyebrow>
        <KindChip kind={season.arc} />
      </div>
      <h2 className="font-serif text-[24px] leading-tight">{season.title}</h2>
      <p className="text-[14px] leading-relaxed text-[#333]">{season.blurb}</p>
      <div className="flex gap-1.5" aria-hidden="true">
        {states.map((state, index) => (
          <span key={slugs[index]} className={`h-1.5 flex-1 border border-black ${state === "done" ? "bg-[#7a1e1e]" : "bg-white"}`} />
        ))}
      </div>
      <p className="text-[13px] text-mute">
        {finished
          ? "Season complete"
          : open
            ? `Today: episode ${at + 1}, ${itemFor(slugs[at] ?? "")?.title ?? ""}`
            : `Episode ${at + 1} unlocks tomorrow`}
        {" · "}Edited by {season.editor.name}
      </p>
      <Link href={href} className="mac-btn mac-btn-default w-fit">
        {finished ? "Revisit the season" : at === 0 ? "Start the season" : open ? `Continue with episode ${at + 1}` : "Open the season"}
      </Link>
    </article>
  );
}
