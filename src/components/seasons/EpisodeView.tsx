"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MODES, MODE_LABELS, setReelMode, useReelMode } from "@/lib/client/reel-mode";
import { finishEpisode, pickAnswer, today, unlockEarly, useSeasonProgress } from "@/lib/client/seasons";
import { byline, edgeAfter, itemFor, type Episode, type Season } from "@/lib/seasons";
import { episodeStates } from "@/lib/seasons/progress";
import { ArticleBody } from "../article/ArticleBody";
import { ListenStage } from "../reel/ListenStage";
import { CheckedBadge, Eyebrow, KindChip, Quote } from "./Parts";

type Step = "recall" | "predict" | "explain" | "reveal" | "next";

const STEP_LABELS: Record<Step, string> = {
  recall: "Recall",
  predict: "Predict",
  explain: "Learn",
  reveal: "Reveal",
  next: "Next",
};

export function EpisodeView({ season, slug }: { season: Season; slug: string }) {
  const index = season.episodes.findIndex((episode) => episode.slug === slug);
  const episode = season.episodes[index];
  if (!episode) return null;
  return <EpisodeFlow season={season} episode={episode} index={index} />;
}

function EpisodeFlow({ season, episode, index }: { season: Season; episode: Episode; index: number }) {
  const slug = episode.slug;
  const item = itemFor(slug);
  const progress = useSeasonProgress(season.slug);
  const slugs = season.episodes.map((entry) => entry.slug);
  const states = episodeStates(slugs, progress, today());
  const steps: Step[] = [...(episode.recall ? (["recall"] as Step[]) : []), "predict", "explain", "reveal", "next"];
  const [step, setStep] = useState<Step>(episode.recall ? "recall" : "predict");
  const [shown, setShown] = useState(false);
  const pick = progress.picks[slug];
  const mode = useReelMode();
  const edge = edgeAfter(season, slug);
  const nextSlug = edge?.to;
  const nextIndex = nextSlug ? slugs.indexOf(nextSlug) : -1;
  const nextState = nextIndex >= 0 ? states[nextIndex] : null;

  useEffect(() => {
    if (step === "reveal") finishEpisode(season.slug, slug);
  }, [step, season.slug, slug]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.querySelector(".mac-body")?.scrollTo({ top: 0 });
  }, [step]);

  if (states[index] === "locked" || states[index] === "waiting") {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 bg-[#f7f4ee] p-8 text-center text-black">
        <Eyebrow>Episode {index + 1}</Eyebrow>
        <p className="font-serif text-[22px]">{states[index] === "locked" ? "Finish the previous episode first." : "This episode unlocks tomorrow."}</p>
        {states[index] === "waiting" && (
          <button type="button" className="mac-btn mac-btn-default" onClick={() => unlockEarly(season.slug, slug)}>
            Watch now anyway
          </button>
        )}
        <Link href={`/season/${season.slug}`} className="mac-btn">
          Back to the season
        </Link>
      </div>
    );
  }

  const go = (to: Step) => setStep(to);
  const position = steps.indexOf(step);
  const previous = episode.recall ? itemFor(episode.recall.from) : undefined;
  const right = pick === episode.prediction.answer;

  return (
    <div className="flex min-h-full flex-col bg-[#f7f4ee] text-black">
      <header className="flex flex-col gap-2 border-b-2 border-black px-5 pt-4 pb-3 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <Link href={`/season/${season.slug}`} className="text-[11px] font-bold tracking-[0.16em] text-mute uppercase hover:text-black">
            {season.title}
          </Link>
          <span className="text-[11px] font-bold tracking-[0.16em] text-[#7a1e1e] uppercase">
            Ep {index + 1} / {slugs.length}
          </span>
        </div>
        <ol className="flex gap-1" aria-label="Episode steps">
          {steps.map((entry, at) => (
            <li key={entry} className="flex flex-1 flex-col gap-1">
              <span className={`h-1 ${at <= position ? "bg-[#7a1e1e]" : "bg-[#d8d2c6]"}`} />
              <span className={`text-[10px] font-semibold ${at === position ? "text-black" : "text-mute"}`}>{STEP_LABELS[entry]}</span>
            </li>
          ))}
        </ol>
      </header>

      <div className="flex flex-1 flex-col gap-5 px-5 py-6 sm:px-8">
        {step === "recall" && episode.recall && (
          <section className="flex flex-col gap-4">
            <Eyebrow>Previously, in episode {index}</Eyebrow>
            <h2 className="font-serif text-[26px] leading-tight">{episode.recall.prompt}</h2>
            <p className="text-[14px] text-mute">Say your answer out loud, then check it.</p>
            {shown ? (
              <div className="mac-card flex flex-col gap-3 p-4">
                <p className="text-[16px] font-semibold">{episode.recall.answer}</p>
                <Quote text={episode.recall.quote} cite={`${byline(previous)}, ${episode.recall.section ?? ""}`} />
                <CheckedBadge />
              </div>
            ) : (
              <button type="button" className="mac-btn w-fit" onClick={() => setShown(true)}>
                Show the answer
              </button>
            )}
            <button type="button" className="mac-btn mac-btn-default w-fit" onClick={() => go("predict")} disabled={!shown}>
              Continue
            </button>
          </section>
        )}

        {step === "predict" && (
          <section className="flex flex-col gap-4">
            <Eyebrow>
              Episode {index + 1} · {episode.year} · {episode.short}
            </Eyebrow>
            <p className="font-serif text-[20px] leading-snug">{item?.title}</p>
            <p className="text-[13px] text-mute">{byline(item)}</p>
            <div className="mac-card flex flex-col gap-3 p-4">
              <Eyebrow>Before you watch, predict</Eyebrow>
              <h2 className="text-[18px] leading-snug font-semibold">{episode.prediction.question}</h2>
              <div className="flex flex-col gap-2" role="radiogroup" aria-label="Your prediction">
                {episode.prediction.options.map((option, at) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={pick === at}
                    onClick={() => pickAnswer(season.slug, slug, at)}
                    className={`border-2 border-black px-3 py-2 text-left text-[15px] transition-colors ${
                      pick === at ? "bg-[#7a1e1e] text-white" : "bg-white hover:bg-[#efe9dd]"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" className="mac-btn mac-btn-default w-fit" disabled={pick === undefined} onClick={() => go("explain")}>
              Lock it in
            </button>
          </section>
        )}

        {step === "explain" && item?.explainer && (
          <section className="flex flex-col gap-4">
            <div role="tablist" aria-label="How to learn it" className="flex gap-1 self-start border-2 border-black bg-white p-0.5">
              {MODES.map((entry) => (
                <button
                  key={entry}
                  type="button"
                  role="tab"
                  aria-selected={mode === entry}
                  onClick={() => setReelMode(entry)}
                  className={`px-3 py-1 text-[13px] font-semibold ${mode === entry ? "bg-black text-white" : "hover:bg-[#efe9dd]"}`}
                >
                  {MODE_LABELS[entry]}
                </button>
              ))}
            </div>
            {mode === "watch" && (
              <video
                key={item.explainer.src}
                className="mx-auto aspect-[9/16] max-h-[70vh] w-full max-w-[380px] border-2 border-black bg-black"
                src={item.explainer.src}
                poster={item.explainer.poster ?? undefined}
                controls
                playsInline
                preload="metadata"
              >
                {item.explainer.captions && <track kind="captions" src={item.explainer.captions} srcLang="en" label="English" default />}
              </video>
            )}
            {mode === "listen" && item.explainer.audio && (
              <div className="relative mx-auto h-[460px] w-full max-w-[380px] border-2 border-black">
                <ListenStage src={item.explainer.audio} poster={item.explainer.poster} title={item.title} active={false} />
              </div>
            )}
            {mode === "read" && item.article && (
              <article className="mac-card bg-white p-4 sm:p-6">
                <ArticleBody src={item.article} />
              </article>
            )}
            <button type="button" className="mac-btn mac-btn-default w-fit" onClick={() => go("reveal")}>
              Reveal the answer
            </button>
          </section>
        )}

        {step === "reveal" && (
          <section className="flex flex-col gap-4">
            <Eyebrow>The answer</Eyebrow>
            <h2 className="font-serif text-[26px] leading-tight">{episode.prediction.options[episode.prediction.answer]}</h2>
            {pick !== undefined && (
              <p className={`text-[14px] font-semibold ${right ? "text-[#1f6b3a]" : "text-[#7a1e1e]"}`}>
                {right ? "You called it." : `You predicted: ${episode.prediction.options[pick]}.`}
              </p>
            )}
            <Quote text={episode.prediction.quote} cite={`${byline(item)}, ${episode.prediction.section ?? ""}`} />
            <CheckedBadge />
            {episode.figure && (
              <figure className="mac-card flex flex-col gap-2 bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={episode.figure.src} alt={episode.figure.caption} className="w-full" />
                <figcaption className="text-[12px] text-mute">{episode.figure.caption}</figcaption>
              </figure>
            )}
            <div className="flex flex-col gap-2 border-t-2 border-black pt-4">
              <Eyebrow>The limits, in the authors&apos; words</Eyebrow>
              <Quote text={episode.limits.quote} cite={`${byline(item)}, ${episode.limits.section ?? ""}`} />
            </div>
            <button type="button" className="mac-btn mac-btn-default w-fit" onClick={() => go("next")}>
              {edge ? "What happened next" : "Finish the season"}
            </button>
          </section>
        )}

        {step === "next" && (
          <section className="flex flex-col gap-4">
            {edge && nextSlug ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Eyebrow>Next episode</Eyebrow>
                  <KindChip kind={edge.kind} />
                </div>
                <h2 className="font-serif text-[24px] leading-tight">{edge.headline}</h2>
                <p className="text-[14px] text-mute">The next paper cites this one. Its own sentence:</p>
                <Quote text={edge.quote} cite={`${byline(itemFor(nextSlug))}, ${edge.section ?? ""}`} />
                <CheckedBadge />
                <div className="mac-card flex flex-col gap-3 p-4">
                  <p className="font-serif text-[18px]">{itemFor(nextSlug)?.title}</p>
                  {nextState === "open" ? (
                    <Link href={`/season/${season.slug}/${nextSlug}`} className="mac-btn mac-btn-default w-fit">
                      Start episode {nextIndex + 1}
                    </Link>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[13px] font-semibold">Unlocks tomorrow</span>
                      <Link
                        href={`/season/${season.slug}/${nextSlug}`}
                        className="mac-btn"
                        onClick={() => unlockEarly(season.slug, nextSlug)}
                      >
                        Watch now anyway
                      </Link>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Eyebrow>Season complete</Eyebrow>
                <h2 className="font-serif text-[26px] leading-tight">{season.title}</h2>
                <p className="text-[15px] leading-relaxed">{season.blurb}</p>
              </>
            )}
            <div className="flex flex-wrap gap-3">
              <Link href={`/discuss/${encodeURIComponent(`sandbox:${slug}`)}`} className="mac-btn">
                Discuss this episode
              </Link>
              <Link href={`/season/${season.slug}`} className="mac-btn">
                Back to the season
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
