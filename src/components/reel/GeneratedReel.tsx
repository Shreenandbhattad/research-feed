"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FeedItem } from "@/lib/feed/types";
import { formatDate } from "@/lib/format";
import { coverColor, pixelBlocks } from "@/lib/palette";
import { wordCount } from "@/lib/reel/text";
import { SCENE_LABELS, type ReelScript, type Scene } from "@/lib/reel/types";
import { PauseIcon, PlayIcon } from "../icons";

type Props = {
  item: FeedItem;
  script: ReelScript;
  active: boolean;
  muted: boolean;
};

type Frame = { kind: "intro" } | Scene;

const MS_PER_WORD = 330;
const MIN_MS = 4500;
const MAX_MS = 14_000;

function frameText(frame: Frame, item: FeedItem): string {
  if (frame.kind === "intro") return item.title;
  if (frame.kind === "method") return frame.steps.join(". ");
  return frame.text;
}

function frameDuration(frame: Frame, item: FeedItem): number {
  return Math.min(MAX_MS, Math.max(MIN_MS, 2000 + wordCount(frameText(frame, item)) * MS_PER_WORD));
}

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.05;
  window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

function SceneCard({ label, accent, children }: { label: string; accent: string; children: React.ReactNode }) {
  return (
    <div className="reel-in mac-win w-full max-w-[420px] !animate-none text-black">
      <div className="mac-tbar">
        <span className="mac-box" aria-hidden="true" />
        <h3 className="mac-title">{label}</h3>
      </div>
      <div className="mac-body !overflow-visible p-4" style={{ borderTopColor: accent }}>
        {children}
      </div>
    </div>
  );
}

function Revealed({ text, className = "" }: { text: string; className?: string }) {
  return (
    <p className={className}>
      {text.split(" ").map((word, index) => (
        <span key={index} className="reel-word" style={{ animationDelay: `${index * 55}ms` }}>
          {word}{" "}
        </span>
      ))}
    </p>
  );
}

function Source({ evidence }: { evidence: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className="font-pixel text-[12px] font-semibold underline"
      >
        {open ? "Hide source" : "Show source"}
      </button>
      {open && (
        <blockquote className="mt-1.5 border-l-4 border-black bg-mac-note px-2 py-1.5 font-mono text-[11px] leading-snug">
          {evidence}
          <span className="mt-1 block text-mute">From the abstract</span>
        </blockquote>
      )}
    </div>
  );
}

function FrameView({ frame, item }: { frame: Frame; item: FeedItem }) {
  const accent = coverColor(item.origin.provider, item.origin.label, item.id);
  if (frame.kind === "intro") {
    const date = formatDate(item.publishedAt);
    const lead = item.authors[0]?.name;
    return (
      <div className="reel-in flex w-full max-w-[440px] flex-col gap-3 text-white">
        <div className="flex flex-wrap gap-1.5">
          <span className="mac-chip bg-white font-bold">{item.origin.label}</span>
          {item.publisher && <span className="mac-chip bg-mac-note">{item.publisher}</span>}
        </div>
        <h2 className="font-pixel text-[28px] leading-[1.08] font-bold text-balance [text-shadow:3px_3px_0_#000]">
          {item.title}
        </h2>
        <p className="text-[13px] font-semibold [text-shadow:1px_1px_0_#000]">
          {lead}
          {item.authors.length > 1 ? ` and ${item.authors.length - 1} more` : ""}
          {date ? `, ${date}` : ""}
        </p>
        <p className="w-fit border-2 border-black bg-white px-2 py-0.5 font-pixel text-[13px] font-bold text-black shadow-[2px_2px_0_#000]">
          Explained in {item.reel?.scenes.length ?? 0} steps
        </p>
      </div>
    );
  }
  if (frame.kind === "question") {
    return (
      <SceneCard label={SCENE_LABELS.question} accent={accent}>
        <div className="flex gap-3">
          <span className="grid size-12 flex-none place-items-center border-2 border-black bg-mac-yellow font-pixel text-[28px] font-bold shadow-[2px_2px_0_#000]">
            ?
          </span>
          <Revealed text={frame.text} className="text-[16px] leading-snug font-semibold" />
        </div>
        <Source evidence={frame.evidence} />
      </SceneCard>
    );
  }
  if (frame.kind === "method") {
    return (
      <SceneCard label={SCENE_LABELS.method} accent={accent}>
        <ol className="flex flex-col gap-2">
          {frame.steps.map((step, index) => (
            <li key={index} className="reel-step flex items-start gap-2.5" style={{ animationDelay: `${200 + index * 650}ms` }}>
              <span
                className="grid size-7 flex-none place-items-center border-2 border-black font-pixel text-[14px] font-bold text-white shadow-[2px_2px_0_#000]"
                style={{ backgroundColor: accent, textShadow: "1px 1px 0 #000" }}
              >
                {index + 1}
              </span>
              <span className="pt-0.5 text-[14px] leading-snug font-medium">{step}</span>
            </li>
          ))}
        </ol>
        <Source evidence={frame.evidence} />
      </SceneCard>
    );
  }
  if (frame.kind === "result") {
    return (
      <SceneCard label={SCENE_LABELS.result} accent={accent}>
        {frame.figure && (
          <div className="reel-pop mb-3 border-2 border-black bg-mac-yellow px-3 py-2 shadow-[3px_3px_0_#000]">
            <p className="font-pixel text-[40px] leading-none font-bold">{frame.figure.value}</p>
            <p className="mt-1 text-[12px] font-semibold">{frame.figure.label}</p>
          </div>
        )}
        <Revealed text={frame.text} className="text-[15px] leading-snug font-semibold" />
        <Source evidence={frame.evidence} />
      </SceneCard>
    );
  }
  if (frame.kind === "caveat") {
    return (
      <SceneCard label={SCENE_LABELS.caveat} accent={accent}>
        <div className="flex gap-3">
          <svg viewBox="0 0 24 24" className="size-12 flex-none" aria-hidden="true">
            <path d="M12 2 23 21H1z" fill="#ffd12a" stroke="#000" strokeWidth="2" strokeLinejoin="round" />
            <rect x="11" y="8" width="2" height="7" fill="#000" />
            <rect x="11" y="17" width="2" height="2" fill="#000" />
          </svg>
          <Revealed text={frame.text} className="text-[15px] leading-snug font-semibold" />
        </div>
        <Source evidence={frame.evidence} />
      </SceneCard>
    );
  }
  return (
    <SceneCard label={SCENE_LABELS.takeaway} accent={accent}>
      <Revealed text={frame.text} className="text-[16px] leading-snug font-semibold" />
      <a
        href={item.canonicalUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => event.stopPropagation()}
        className="mac-btn mt-3"
      >
        Read the paper
      </a>
      <Source evidence={frame.evidence} />
    </SceneCard>
  );
}

export function GeneratedReel({ item, script, active, muted }: Props) {
  const frames: Frame[] = [{ kind: "intro" }, ...script.scenes];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    setIndex(0);
    setPaused(false);
  }
  const frame = frames[index]!;
  const blocks = pixelBlocks(item.id, 7);
  const background = coverColor(item.origin.provider, item.origin.label, item.id);

  const go = useCallback(
    (step: number) => setIndex((current) => (current + step + frames.length) % frames.length),
    [frames.length],
  );

  const remaining = useRef(0);
  const timedIndex = useRef(-1);

  useEffect(() => {
    if (!active) {
      timedIndex.current = -1;
      return;
    }
    if (paused) return;
    if (timedIndex.current !== index) {
      timedIndex.current = index;
      remaining.current = frameDuration(frame, item);
    }
    const started = Date.now();
    const timer = setTimeout(() => {
      timedIndex.current = -1;
      go(1);
    }, remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - started;
    };
  }, [active, paused, index, frame, item, go]);

  useEffect(() => {
    if (!active || paused || muted) {
      stopSpeaking();
      return;
    }
    const label = frame.kind === "intro" ? "" : `${SCENE_LABELS[frame.kind]}. `;
    speak(label + frameText(frame, item));
    return stopSpeaking;
  }, [active, paused, muted, frame, item]);

  const onTap = (event: React.MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    if (event.detail === 0 || (x > 0.3 && x < 0.7)) setPaused((value) => !value);
    else go(x <= 0.3 ? -1 : 1);
  };

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ backgroundColor: background }}>
      {blocks.map((block, position) => (
        <span
          key={position}
          aria-hidden="true"
          className="reel-float absolute border-2 border-black opacity-50"
          style={{
            left: `${block.x}%`,
            top: `${block.y}%`,
            width: `${block.size * 0.7}%`,
            aspectRatio: "1",
            backgroundColor: block.color,
            boxShadow: "3px 3px 0 #000",
            animationDelay: `${position * -1.7}s`,
          }}
        />
      ))}
      <div aria-hidden="true" className="mac-dither absolute inset-0" />

      <div className="safe-top absolute inset-x-3 top-[34px] z-20 flex gap-1" aria-hidden="true">
        {frames.map((entry, position) => (
          <span key={position} className="h-[6px] flex-1 overflow-hidden border border-black bg-white/50">
            {position < index && <span className="block h-full w-full bg-black" />}
            {position === index && active && (
              <span
                key={`${index}-${frames.length}`}
                className="reel-progress block h-full bg-black"
                style={{
                  animationDuration: `${frameDuration(entry, item)}ms`,
                  animationPlayState: paused ? "paused" : "running",
                }}
              />
            )}
          </span>
        ))}
      </div>

      <button
        type="button"
        data-tap-target
        onClick={onTap}
        aria-label={paused ? "Resume reel" : "Pause reel"}
        className="absolute inset-0 z-10 cursor-pointer"
      />

      <div className="pointer-events-none absolute inset-x-0 top-[56px] bottom-[42%] z-20 flex items-center justify-center px-4 pr-[72px]">
        <div key={index} className="pointer-events-auto flex w-full justify-center">
          <FrameView frame={frame} item={item} />
        </div>
      </div>

      {paused && active && (
        <span className="pointer-events-none absolute top-1/2 left-1/2 z-30 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[10px] border-2 border-black bg-white shadow-[3px_3px_0_#000]">
          <PauseIcon size={28} />
        </span>
      )}
      {!active && (
        <span className="pointer-events-none absolute top-1/2 left-1/2 z-30 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[10px] border-2 border-black bg-white shadow-[3px_3px_0_#000]">
          <PlayIcon size={28} />
        </span>
      )}
    </div>
  );
}
