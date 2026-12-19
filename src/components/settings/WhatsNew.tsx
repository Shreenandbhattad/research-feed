"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { RELEASES } from "@/lib/changelog/releases";
import { formatDate } from "@/lib/format";
import { PlayIcon } from "../icons";

const SWIPE_PX = 40;

export function WhatsNew() {
  const [index, setIndex] = useState(0);
  const start = useRef<number | null>(null);
  const release = RELEASES[index];
  if (!release) return null;
  const go = (next: number) => setIndex(Math.min(RELEASES.length - 1, Math.max(0, next)));

  return (
    <div
      className="flex flex-col gap-3"
      onPointerDown={(event) => {
        start.current = event.clientX;
      }}
      onPointerUp={(event) => {
        if (start.current === null) return;
        const delta = event.clientX - start.current;
        start.current = null;
        if (delta <= -SWIPE_PX) go(index + 1);
        if (delta >= SWIPE_PX) go(index - 1);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(index + 1);
        if (event.key === "ArrowLeft") go(index - 1);
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label="What's new"
    >
      <article key={release.version} className="rise-in border-2 border-black bg-white p-4 shadow-[2px_2px_0_#000]" aria-live="polite">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mac-chip !bg-black font-bold !text-white">v{release.version}</span>
          {index === 0 && <span className="mac-chip !bg-mac-yellow font-bold">Latest</span>}
          <span className="ml-auto text-[13px] text-mute">{formatDate(release.date)}</span>
        </div>
        <h3 className="mt-2.5 text-[17px] leading-snug font-bold">{release.title}</h3>
        <ul className="mt-2 flex flex-col gap-1.5">
          {release.highlights.map((line) => (
            <li key={line} className="flex gap-2 text-[14px] leading-snug">
              <span aria-hidden="true" className="mt-[7px] size-1.5 flex-none bg-black" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
        {release.reels?.length ? (
          <nav aria-label="Watch the new reels" className="mt-3 grid border-t border-black/15 pt-1">
            {release.reels.map(({ id, title }) => (
              <Link
                key={id}
                href={"/reels?start=" + encodeURIComponent(id)}
                prefetch={false}
                className="flex items-center gap-2 py-2 text-sm font-semibold text-blue-800 hover:underline"
              >
                <PlayIcon size={14} className="shrink-0" />
                {title}
              </Link>
            ))}
          </nav>
        ) : null}
      </article>
      <p className="text-center text-[13px] text-mute">
        {index + 1} of {RELEASES.length}
      </p>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="mac-btn !px-3" aria-label="Newer update">
          ‹
        </button>
        <div className="flex min-w-0 flex-1 flex-wrap justify-center gap-1" role="tablist" aria-label="Updates">
          {RELEASES.map((entry, position) => (
            <button
              key={entry.version}
              type="button"
              role="tab"
              aria-selected={position === index}
              aria-label={`Version ${entry.version}`}
              onClick={() => go(position)}
              className={`h-2.5 border border-black transition-all ${position === index ? "w-5 bg-black" : "w-2.5 bg-white"}`}
            />
          ))}
        </div>
        <button type="button" onClick={() => go(index + 1)} disabled={index === RELEASES.length - 1} className="mac-btn !px-3" aria-label="Older update">
          ›
        </button>
      </div>
    </div>
  );
}
