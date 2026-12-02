"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/lib/client/auth";
import { BubbleIcon, CloseIcon, PaperIcon, ReelsIcon } from "./icons";

const SEEN_KEY = "rf-welcome-v1";
const SHOW_SECONDS = 25;

let seenAtStart: boolean | undefined;

function wasSeen(): boolean {
  if (seenAtStart === undefined) {
    try {
      seenAtStart = window.localStorage.getItem(SEEN_KEY) !== null;
    } catch {
      seenAtStart = true;
    }
  }
  return seenAtStart;
}

const noop = () => () => {};

const PILLARS = [
  {
    Icon: ReelsIcon,
    color: "bg-mac-pink",
    title: "Discover",
    text: "Short explainers of recent papers and articles in AI, politics, psychology, economics and more.",
  },
  {
    Icon: BubbleIcon,
    color: "bg-mac-cyan",
    title: "Debate",
    text: "Ask questions, add evidence and share your take in threaded discussions.",
  },
  {
    Icon: PaperIcon,
    color: "bg-mac-yellow",
    title: "Research",
    text: "Save posts, follow people and open the original paper in one tap.",
  },
];

export function WelcomeIntro() {
  const { status } = useAuth();
  const pathname = usePathname();
  const seen = useSyncExternalStore(noop, wasSeen, () => true);
  const [closed, setClosed] = useState(false);
  const eligible = !seen && !closed && (status === "signed-out" || status === "disabled") && !pathname.startsWith("/login");

  useEffect(() => {
    if (!eligible) return;
    try {
      window.localStorage.setItem(SEEN_KEY, new Date().toISOString());
    } catch {}
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setClosed(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [eligible]);

  if (!eligible) return null;
  const close = () => setClosed(true);

  return createPortal(
    <div className="sheet-backdrop fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-3" onClick={close} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        onClick={(event) => event.stopPropagation()}
        className="welcome-card sheet-panel mac-card flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden text-black"
      >
        <div className="mac-tbar !mx-0 flex items-center">
          <button type="button" onClick={close} aria-label="Close" className="ml-1 grid size-5 place-items-center border-2 border-black bg-white">
            <CloseIcon size={12} />
          </button>
          <h2 className="mac-title">Welcome</h2>
        </div>
        <div className="overflow-y-auto px-5 pt-5 pb-4">
          <span aria-hidden="true" className="mac-rainbow-h mb-4 block h-2 w-16 border-2 border-black" />
          <div className="flex items-center gap-2">
            <Image src="/brand/citetheory-mark.png" alt="" width={36} height={36} priority className="size-9" />
            <span className="text-[24px] font-bold tracking-tight text-[#0B1437]">Citetheory</span>
          </div>
          <h1 id="welcome-title" className="mt-1 text-[27px] leading-[1.1] font-extrabold tracking-[-0.02em] text-balance">
            New research, in a minute. Then the conversation.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#333]">
            Citetheory turns recent papers and articles into short explainers, links every post to its source, and gives each one a
            place to discuss it.
          </p>
          <ul className="mt-5 flex flex-col gap-3">
            {PILLARS.map(({ Icon, color, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className={`grid size-10 flex-none place-items-center border-2 border-black shadow-[2px_2px_0_#000] ${color}`}>
                  <Icon size={20} />
                </span>
                <span>
                  <span className="block font-pixel text-[15px] font-bold">{title}</span>
                  <span className="block text-[13px] leading-snug text-[#444]">{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" onClick={close} className="mac-btn mac-btn-default">
              Start exploring
            </button>
            {status === "signed-out" && (
              <Link href={`/login?next=${encodeURIComponent(pathname)}`} onClick={close} className="mac-btn">
                Sign in
              </Link>
            )}
            <span className="ml-auto text-[12px] font-semibold text-mute italic">Every post leads you deeper into its topic.</span>
          </div>
        </div>
        <div className="h-1.5 w-full bg-black/10" aria-hidden="true">
          <div className="welcome-timer h-full bg-black" style={{ animationDuration: `${SHOW_SECONDS}s` }} onAnimationEnd={close} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
