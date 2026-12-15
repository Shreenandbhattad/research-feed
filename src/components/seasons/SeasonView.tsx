"use client";

import Link from "next/link";
import { today, unlockEarly, useSeasonProgress } from "@/lib/client/seasons";
import { byline, edgeAfter, itemFor, type Season } from "@/lib/seasons";
import { currentIndex, episodeStates, type EpisodeState } from "@/lib/seasons/progress";
import { CheckedBadge, Eyebrow, KindChip, Quote } from "./Parts";

const STATE_LABELS: Record<EpisodeState, string> = {
  done: "Watched",
  open: "Today",
  waiting: "Unlocks tomorrow",
  locked: "Locked",
};

export function SeasonView({ season }: { season: Season }) {
  const progress = useSeasonProgress(season.slug);
  const slugs = season.episodes.map((episode) => episode.slug);
  const states = episodeStates(slugs, progress, today());
  const done = states.filter((state) => state === "done").length;
  const next = currentIndex(states);

  return (
    <div className="flex min-h-full flex-col bg-[#f7f4ee] text-black">
      <header className="flex flex-col gap-3 border-b-2 border-black px-5 py-6 sm:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <Eyebrow>Season · {season.episodes.length} episodes</Eyebrow>
          <KindChip kind={season.arc} />
        </div>
        <h2 className="font-serif text-[32px] leading-tight text-balance">{season.title}</h2>
        <p className="max-w-[34rem] text-[15px] leading-relaxed text-[#333]">{season.blurb}</p>
        <p className="text-[13px] text-mute">
          Edited by <span className="font-semibold text-black">{season.editor.name}</span>
        </p>
        <CheckedBadge text={`${season.claims} claims checked against the cited source`} />
        <div className="mt-1 flex items-center gap-3">
          <div className="h-1.5 flex-1 border border-black bg-white" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={slugs.length}>
            <div className="h-full bg-[#7a1e1e] transition-[width] duration-500" style={{ width: `${(done / slugs.length) * 100}%` }} />
          </div>
          <span className="text-[12px] font-semibold tabular-nums">
            {done} of {slugs.length}
          </span>
        </div>
        {next < slugs.length && states[next] === "open" && (
          <Link href={`/season/${season.slug}/${slugs[next]}`} className="mac-btn mac-btn-default w-fit">
            {done === 0 ? "Start episode 1" : `Continue with episode ${next + 1}`}
          </Link>
        )}
        {done === slugs.length && <p className="text-[15px] font-semibold">Season complete. You followed the whole argument.</p>}
      </header>

      <ol className="flex flex-col px-5 py-6 sm:px-8">
        {season.episodes.map((episode, index) => {
          const item = itemFor(episode.slug);
          const state = states[index];
          const edge = edgeAfter(season, episode.slug);
          const reachable = state === "done" || state === "open";
          return (
            <li key={episode.slug} className="flex flex-col">
              <div className={`mac-card flex gap-3 p-3 ${state === "locked" ? "opacity-60" : ""}`}>
                {item?.explainer?.poster && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.explainer.poster} alt="" className="h-28 w-16 shrink-0 border-2 border-black object-cover" />
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Eyebrow>
                    Episode {index + 1} · {episode.year} · {episode.short}
                  </Eyebrow>
                  <p className="font-serif text-[18px] leading-snug">{item?.title}</p>
                  <p className="text-[12px] text-mute">{byline(item)}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                    <span className={`text-[12px] font-bold ${state === "open" ? "text-[#7a1e1e]" : "text-mute"}`}>
                      {state === "done" ? "✓ " : ""}
                      {state ? STATE_LABELS[state] : ""}
                    </span>
                    {reachable && (
                      <Link href={`/season/${season.slug}/${episode.slug}`} className="mac-btn !py-0.5 !text-[13px]">
                        {state === "done" ? "Rewatch" : "Start"}
                      </Link>
                    )}
                    {state === "waiting" && (
                      <button type="button" className="mac-btn !py-0.5 !text-[13px]" onClick={() => unlockEarly(season.slug, episode.slug)}>
                        Watch now anyway
                      </button>
                    )}
                  </div>
                </div>
              </div>
              {edge && (
                <div className="ml-7 flex flex-col gap-2 border-l-2 border-dashed border-black py-4 pl-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <KindChip kind={edge.kind} />
                    <span className="text-[14px] font-semibold">{edge.headline}</span>
                  </div>
                  {state === "done" ? (
                    <Quote text={edge.quote} cite={`${byline(itemFor(edge.to))}, ${edge.section ?? ""}`} />
                  ) : (
                    <p className="text-[13px] text-mute">Finish episode {index + 1} to see the sentence that links them.</p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
