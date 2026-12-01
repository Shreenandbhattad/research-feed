"use client";

import Link from "next/link";
import { useAuth } from "@/lib/client/auth";
import { useMyCommentCount } from "../discuss/useMyCommentCount";
import { libraryActions, useLibrary } from "@/lib/client/library";
import { SHUFFLE, SHUFFLE_MINUTES, useWallpaper, wallpaperActions, WALLPAPERS } from "@/lib/client/wallpaper";
import { useToast } from "../desktop/Toast";
import { ChevronIcon } from "../icons";
import { Panel } from "./Panel";
import { TastePanel } from "./TastePanel";
import { WhatsNew } from "./WhatsNew";

const RESEARCH = [
  {
    title: "Paper2Video: Automatic Video Generation from Scientific Papers",
    note: "Turning papers into short videos (2025)",
    url: "https://arxiv.org/abs/2510.05096",
  },
  {
    title: "PaperTok: Generative AI for Short-form Research Videos",
    note: "Researcher control over generated videos (CHI 2026)",
    url: "https://doi.org/10.1145/3772318.3790553",
  },
  {
    title: "Topic-Centric Explanations for News Recommendation",
    note: "Explaining why an item is in your feed (2024)",
    url: "https://doi.org/10.1145/3680295",
  },
  {
    title: "A Value and Variety-Aware News Recommendation System",
    note: "Keeping a feed varied (2024)",
    url: "https://doi.org/10.1177/10776990241246680",
  },
  {
    title: "FaStFact: Long-Form Factuality Evaluations in LLMs",
    note: "Checking generated claims against sources (EMNLP Findings 2025)",
    url: "https://aclanthology.org/2025.findings-emnlp.1295/",
  },
];

export function SettingsView() {
  const { index } = useWallpaper();
  const { status } = useAuth();
  const commentCount = useMyCommentCount();
  const { liked, saved, hidden } = useLibrary();
  const notify = useToast();
  const savedCount = Object.keys(saved).length;
  const likedCount = Object.keys(liked).length;

  const clear = () => {
    if (!window.confirm("Clear everything you saved, liked and hid on this device?")) return;
    libraryActions.clear();
    notify("Library cleared");
  };

  return (
    <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
      <Panel title="Your library">
        <div className="grid grid-cols-3 gap-3 text-center">
          {(
            [
              ["Saved", savedCount, "/saved"],
              ["Liked", likedCount, "/saved"],
              ["Comments", commentCount ?? "-", status === "signed-in" ? "/comments" : "/login?next=/comments"],
            ] as const
          ).map(([label, value, href]) => (
            <Link
              key={label}
              href={href}
              className="flex flex-col-reverse border-2 border-black bg-white py-2 shadow-[2px_2px_0_#000] hover:bg-[#f0f0f0]"
            >
              <span className="mt-1 text-[12px] text-mute">{label}</span>
              <span className="font-pixel text-[22px] leading-none font-bold">{value}</span>
            </Link>
          ))}
        </div>
        <p className="mt-4 text-[13px] text-mute">
          {status === "signed-in"
            ? "Your library is synced to your account."
            : status === "disabled"
              ? "Your library is stored in this browser only."
              : "Your library is stored in this browser. Sign in to keep it on every device."}
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link href="/saved" className="mac-btn mac-btn-default">
            Open saved and liked
          </Link>
          <button
            type="button"
            className="mac-btn"
            disabled={hidden.length === 0}
            onClick={() => {
              libraryActions.unhideAll();
              notify("Hidden posts are back in your feed");
            }}
          >
            Show hidden posts
          </button>
          <button type="button" className="mac-btn" onClick={clear}>
            Clear library
          </button>
        </div>
      </Panel>

      <Panel title="Your taste">
        <TastePanel />
      </Panel>

      <Panel title="What's new">
        <WhatsNew />
      </Panel>

      <Panel title="About">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="mac-rainbow-v block size-12 flex-none border-2 border-black shadow-[2px_2px_0_#000]" />
          <div>
            <p className="font-pixel text-[18px] font-bold">Citetheory</p>
            <p className="text-[13px] text-mute">Papers, articles and the stories you follow, always linked to the source.</p>
          </div>
        </div>
        <ul className="mt-4 border-2 border-black">
          <li>
            <Link
              href="/settings/founders"
              className="flex items-center justify-between bg-white px-3 py-2.5 font-pixel text-[15px] font-semibold hover:bg-black hover:text-white"
            >
              Founders
              <ChevronIcon size={16} />
            </Link>
          </li>
        </ul>
      </Panel>

      <Panel title="Research and data">
        <p className="text-[13px] text-mute">The research that shapes how we explain papers and follow stories.</p>
        <ul className="mt-3 border-2 border-black">
          {RESEARCH.map((paper, index) => (
            <li key={paper.url} className={index > 0 ? "border-t-2 border-dotted border-black" : ""}>
              <a
                href={paper.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 bg-white px-3 py-2.5 hover:bg-black hover:text-white"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] leading-snug font-semibold">{paper.title}</span>
                  <span className="block text-[12px] text-mute group-hover:text-white/70">{paper.note}</span>
                </span>
                <ChevronIcon size={16} className="flex-none" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13px] text-mute">
          Papers, summaries and video explainers in the feed come from{" "}
          <a href="https://www.alphaxiv.org" target="_blank" rel="noopener noreferrer" className="font-semibold text-black underline">
            alphaXiv
          </a>{" "}
          and{" "}
          <a href="https://arxiv.org" target="_blank" rel="noopener noreferrer" className="font-semibold text-black underline">
            arXiv
          </a>
          , and belong to their authors. Every post links to its original.
        </p>
      </Panel>

      <Panel title="Desktop picture">
        <ul className="grid grid-cols-3 gap-3">
          {WALLPAPERS.map((wallpaper, position) => (
            <li key={wallpaper.name}>
              <button
                type="button"
                onClick={() => wallpaperActions.set(position)}
                aria-pressed={index === position}
                className="flex w-full flex-col items-center gap-1.5"
              >
                <span
                  className={`block aspect-[4/3] w-full border-2 border-black ${
                    index === position ? "shadow-[3px_3px_0_#000] outline-2 outline-offset-2 outline-black" : ""
                  }`}
                  style={wallpaper.style}
                />
                <span
                  className={`px-1 font-pixel text-[13px] font-semibold ${index === position ? "bg-black text-white" : ""}`}
                >
                  {wallpaper.name}
                </span>
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => wallpaperActions.shuffle()}
              aria-pressed={index === SHUFFLE}
              className="flex w-full flex-col items-center gap-1.5"
              title={`A new desktop picture every ${SHUFFLE_MINUTES} minutes`}
            >
              <span
                className={`grid aspect-[4/3] w-full grid-cols-2 grid-rows-2 border-2 border-black ${
                  index === SHUFFLE ? "shadow-[3px_3px_0_#000] outline-2 outline-offset-2 outline-black" : ""
                }`}
              >
                {WALLPAPERS.slice(0, 4).map((wallpaper) => (
                  <span key={wallpaper.name} className="block" style={wallpaper.style} />
                ))}
              </span>
              <span className={`px-1 font-pixel text-[13px] font-semibold ${index === SHUFFLE ? "bg-black text-white" : ""}`}>
                Shuffle
              </span>
            </button>
          </li>
        </ul>
        <p className="mt-3 text-[12px] text-mute">Shuffle shows a new desktop picture every {SHUFFLE_MINUTES} minutes.</p>
      </Panel>
    </div>
  );
}
