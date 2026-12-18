"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useDepth } from "@/lib/client/depth";
import { learn } from "@/lib/depth";
import { pilots, questionPath, withLevel, type Pilot } from "@/lib/pilot";
import { useTaste } from "@/lib/client/taste";
import type { FeedItem } from "@/lib/feed/types";
import { useLibrary } from "@/lib/client/library";
import { PlayIcon } from "../icons";

function QuickCall({ pilot, next }: { pilot: Pilot; next?: () => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const { level, store } = useDepth();
  const [answered, setAnswered] = useState<Pilot | null>(null);
  const showing = answered ?? pilot;
  const { call } = showing;
  return (
    <section className="quick-call mac-card" aria-label="Make a call">
      <div className="mac-tbar !mx-0">
        <h2 className="mac-title">Make a call</h2>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2 text-sm font-bold">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <circle cx="12" cy="12" r="10" />
            <circle cx="12" cy="12" r="5.5" />
            <circle cx="12" cy="12" r="1.3" />
          </svg>
          {pilot.topic}
          <span className="mac-chip ml-auto capitalize">{call.key.replace("call", "") || "standard"}</span>
        </div>
        <h2 className="mt-4 mb-4 text-lg leading-snug font-bold tracking-tight">{call.question}</h2>
        {pick === null ? (
          <>
            <div className="grid gap-2">
              {call.choices.map((choice, i) => (
                <button
                  className="call-option"
                  key={choice}
                  onClick={() => {
                    setAnswered(pilot);
                    setPick(i);
                    store.update((value) => learn(value, level, questionPath(pilot, call), i === call.correct));
                  }}
                >
                  <span>{String.fromCharCode(65 + i)}</span>
                  {choice}
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-medium text-mute">
              Private guess
              <button onClick={() => setPick(-1)} className="font-semibold text-black hover:underline">
                Reveal answer →
              </button>
            </div>
          </>
        ) : (
          <div className="text-sm leading-relaxed">
            <div role="status">
              <strong>
                {pick === call.correct
                  ? "You called it!"
                  : pick < 0
                    ? "The finding"
                    : "You picked " + call.choices[pick] + "."}
              </strong>
              <p className="my-2">{call.answer}</p>
              <p className="text-mute">{call.limit}</p>
            </div>
            <div className="mt-4 flex justify-between gap-2 font-semibold">
              <Link className="underline" href={questionPath(showing)}>
                See the evidence
              </Link>
              {next && <button onClick={next}>Next →</button>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function Discovery({ posts }: { posts: FeedItem[] }) {
  const profile = useTaste();
  const { level, value } = useDepth();
  const { hiddenSet } = useLibrary();
  const [index, setIndex] = useState(0);
  const available = pilots.filter((p) => !hiddenSet.has(p.id)).map((p) => withLevel(p, level));
  const topics = (p: Pilot) => [p.topic, ...(posts.find((item) => item.id === p.id)?.topics ?? [])];
  const affinity = (p: Pilot) => Math.max(0, ...topics(p).map((t) => profile.topics[t] ?? 0));
  const ordered = available
    .slice()
    .reverse()
    .filter((p) => !topics(p).some((t) => profile.muted.includes(t)))
    .sort((a, b) => affinity(b) - affinity(a));
  const current = ordered.length ? ordered[index % ordered.length] : undefined;
  return (
    <aside className="discovery">
      {current && (
        <QuickCall
          key={current.id + value.mode}
          pilot={current}
          next={ordered.length > 1 ? () => setIndex((i) => i + 1) : undefined}
        />
      )}
      {ordered.length > 0 && (
        <section className="mac-card">
          <div className="mac-tbar !mx-0">
            <h2 className="mac-title">Short films</h2>
          </div>
          <div className="grid gap-4 p-3">
            {[...ordered.slice(1), ordered[0]!].map((p) => (
              <Link
                key={p.slug}
                href={"/reels?start=" + encodeURIComponent(p.id)}
                className="group flex items-center gap-3"
              >
                <Image
                  src={"/premade/" + p.slug + "-art.webp"}
                  unoptimized
                  width={84}
                  height={66}
                  className="h-auto w-[84px] shrink-0 border-2 border-black transition-transform motion-safe:group-hover:scale-105"
                  alt=""
                />
                <div>
                  <h3 className="text-sm leading-snug font-semibold tracking-tight group-hover:underline">
                    {p.start.question}
                  </h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-mute">
                    <PlayIcon size={12} />
                    {p.duration} · {p.topic}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </aside>
  );
}
