"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/client/auth";
import { loadInbox, type Share } from "@/lib/client/social";
import { discussPath } from "@/lib/discuss/format";
import { trailPath } from "@/lib/feed/similar-path";
import type { FeedItem } from "@/lib/feed/types";
import { learn } from "@/lib/depth";
import { useDepth } from "@/lib/client/depth";
import { storyFor, questionPath, stepLevel, steps, withLevel } from "@/lib/pilot";
import { useToast } from "../desktop/Toast";
import { ShareSheet } from "../social/ShareSheet";
import { PlayIcon } from "../icons";
import { QuestionLinks } from "./QuestionLinks";
import { SaveQuestion } from "./SavedQuestions";

function FriendCalls({ itemId, step }: { itemId: string; step: string }) {
  const { account } = useAuth();
  const me = account?.id;
  const [result, setResult] = useState<{ owner: string; calls: Share[] } | null>(null);
  useEffect(() => {
    if (!me) return;
    let ignore = false;
    loadInbox(me)
      .then((inbox) => {
        const calls = inbox.filter((s) => s.item.id === itemId && s.questionStep === step && s.response);
        if (!ignore) setResult({ owner: me, calls });
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [me, itemId, step]);

  if (!result || result.owner !== me || !result.calls.length) return null;
  return (
    <section className="grid gap-2 border-y border-black py-3 text-sm">
      <h3 className="font-bold">How your friends called it</h3>
      {result.calls.map((s) => (
        <p key={s.id} className="break-words">
          <strong>{s.sender?.displayName || s.sender?.username || "A friend"}</strong> · {s.response}
        </p>
      ))}
    </section>
  );
}

export function QuestionView({ item, step }: { item: FeedItem; step: string }) {
  const source = storyFor(item)!;
  const { store, level } = useDepth();
  const q = steps(source).find((s) => s.key === step)!;
  const call = "choices" in q;
  const difficulty = stepLevel(step);
  const pilot = withLevel(source, difficulty);
  const next = withLevel(source, level);
  const [pick, setPick] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [sharing, setSharing] = useState(false);
  const notify = useToast();
  const revealed = !call || pick !== null;
  const path = questionPath(pilot, q);
  const response =
    pick !== null && pick >= 0 ? [pilot.call.choices[pick], reason.trim()].filter(Boolean).join(" · ") : undefined;
  const share = (
    <button className="mac-btn" onClick={() => setSharing(true)}>
      Share question ↗
    </button>
  );
  return (
    <article className="mx-auto max-w-[650px] bg-white text-[15px] leading-relaxed">
      <nav className="flex items-center gap-3 border-b-2 border-black px-4 py-2 text-sm font-semibold">
        <Link href="/" className="underline">
          ← For You
        </Link>
        <span> / </span>
        <Link href={questionPath(pilot)} className="truncate underline">
          {pilot.topic}
        </Link>
        <a href={item.canonicalUrl} target="_blank" rel="noopener noreferrer" className="ml-auto underline">
          Original ↗
        </a>
      </nav>
      <header className="flex items-center gap-3 border-b-2 border-black p-4" style={{ background: pilot.color }}>
        <div className="flex-1">
          <p className="mb-2 font-mono text-xs font-bold tracking-widest uppercase">
            {call ? "Make a call" : q.key === pilot.start.key ? "The big question" : "Follow-up"} · {difficulty} ·{" "}
            {item.publisher}
          </p>
          <h2 className="text-[23px] sm:text-[26px] leading-[1.08] font-extrabold tracking-tight text-balance">
            {q.question}
          </h2>
        </div>
        <Image
          width={108}
          height={84}
          alt=""
          loading="eager"
          src={pilot.art ?? "/premade/" + pilot.slug + "-art.webp"}
          unoptimized
          className="h-auto w-[26%] rounded-lg border-2 border-black shadow-[2px_2px_0_#000]"
        />
      </header>
      {sharing && (
        <ShareSheet
          item={item}
          question={q}
          response={response}
          notify={notify}
          onClose={() => setSharing(false)}
        />
      )}
      {!revealed ? (
        <div className="grid gap-3 p-4">
          <p className="text-sm">Pick one to see the evidence. Your guess stays private.</p>
          <input
            value={reason}
            maxLength={160}
            autoComplete="off"
            placeholder="My hunch, and why (optional)"
            aria-label="Private reason for my prediction"
            className="mac-input w-full"
            onChange={(event) => setReason(event.target.value)}
          />
          {pilot.call.choices.map((choice, i) => (
            <button
              key={choice}
              className="mac-card flex items-center gap-3 px-3 py-3 text-left font-semibold hover:bg-mac-note"
              onClick={() => {
                setPick(i);
                store.update((value) => learn(value, difficulty, path, i === pilot.call.correct));
              }}
            >
              <span
                className="grid size-7 shrink-0 place-items-center rounded-full border border-black"
                style={{ background: pilot.color }}
              >
                {String.fromCharCode(65 + i)}
              </span>
              <span>{choice}</span>
            </button>
          ))}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <button onClick={() => setPick(-1)} className="text-sm font-semibold underline">
              Skip to answer
            </button>
            {share}
          </div>
        </div>
      ) : (
        <div className="grid gap-3 p-4">
          <div role="status">
            {pick !== null && pick >= 0 && (
              <p className="mb-2 text-sm font-semibold">
                {pick === pilot.call.correct ? "You called it." : "You picked “" + pilot.call.choices[pick] + "”."}
              </p>
            )}
            {pick !== null && pick >= 0 && reason.trim() && (
              <p className="mb-2 text-sm italic break-words">“{reason}”</p>
            )}
            <p className="text-lg leading-snug font-bold">{q.answer}</p>
          </div>
          <p>{q.evidence}</p>
          <p className="border-l-4 border-black bg-[#fff5ce] p-3">
            <strong className="mb-1 block">What’s still open</strong>
            {q.limit}
          </p>
          <div className="grid gap-1 text-sm">
            <a className="font-semibold underline" href={pilot.study.url} target="_blank" rel="noopener noreferrer">
              {pilot.study.label} ↗
            </a>
            {step === "campus" && (
              <a
                className="underline"
                href="https://github.com/mit-acl/meridian"
                target="_blank"
                rel="noopener noreferrer"
              >
                Meridian code ↗
              </a>
            )}
            {!pilot.generated && <a className="underline" href={item.canonicalUrl} target="_blank" rel="noopener noreferrer">
              {item.title} ↗
            </a>}
            <span className="text-mute">
              {item.authors[0]?.name?.split(" | ")[0]} · {item.publisher} {item.sourceType}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link className="mac-btn mac-btn-default" href={"/reels?start=" + encodeURIComponent(item.id)}>
              <PlayIcon size={14} /> Watch {pilot.duration}
            </Link>
            <Link href={discussPath(item.id)} className="mac-btn">
              Discuss
            </Link>
          </div>
          {call && <FriendCalls itemId={item.id} step={step} />}
          <QuestionLinks pilot={next} current={step} />
          <div className="flex flex-wrap gap-2">
            <SaveQuestion title={q.question} path={path} />
            {share}
          </div>
          <p className="text-xs text-mute">Find saved questions in For You on this device.</p>
          <div className="flex justify-between gap-3 border-t border-black pt-3 text-sm font-semibold underline">
            <Link href="/">← Keep scrolling</Link>
            <Link prefetch={false} href={trailPath(item.id)}>
              Research trail ↗
            </Link>
          </div>
        </div>
      )}
    </article>
  );
}
