"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { libraryActions, useLibrary } from "@/lib/client/library";
import type { FeedItem } from "@/lib/feed/types";
import { Cover } from "../feed/Cover";
import { BookmarkIcon, HeartIcon, PlayIcon } from "../icons";

type Tab = "saved" | "liked";

function Tile({ item, onRemove, removeLabel }: { item: FeedItem; onRemove: () => void; removeLabel: string }) {
  const poster = item.explainer?.poster ?? item.thumbnailUrl;
  return (
    <li className="group relative aspect-square border-2 border-black bg-black shadow-[2px_2px_0_#000]">
      <a
        href={item.canonicalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="relative block size-full overflow-hidden"
        title={item.title}
      >
        {poster ? (
          <>
            <Image src={poster} alt="" fill sizes="200px" className="object-cover" />
            <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-black/70 px-1.5 py-1 text-[11px] leading-tight font-semibold text-white">
              {item.title}
            </span>
            <span className="absolute top-1.5 left-1.5 grid size-5 place-items-center border border-black bg-white">
              <PlayIcon size={11} />
            </span>
          </>
        ) : (
          <Cover item={item} compact />
        )}
        <span className="sr-only">{item.title}</span>
      </a>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`${removeLabel}: ${item.title}`}
        className="mac-box absolute top-1 right-1 !size-[18px] opacity-90 group-hover:opacity-100"
      />
    </li>
  );
}

export function SavedView() {
  const { liked, saved, hidden } = useLibrary();
  const [tab, setTab] = useState<Tab>("saved");
  const items = Object.values(tab === "saved" ? saved : liked);
  const stats = [
    { label: "Saved", value: Object.keys(saved).length },
    { label: "Liked", value: Object.keys(liked).length },
    { label: "Hidden", value: hidden.length },
  ];

  return (
    <div className="flex min-h-full flex-col">
      <section className="flex items-center gap-4 border-b-2 border-black bg-white px-4 py-5">
        <span aria-hidden="true" className="mac-rainbow-v block size-20 flex-none border-2 border-black shadow-[3px_3px_0_#000]" />
        <div className="min-w-0 flex-1">
          <h2 className="font-pixel text-[24px] leading-none font-bold">Your library</h2>
          <p className="mt-1 text-[13px] text-mute">Everything you saved or liked, kept on this device.</p>
          <dl className="mt-3 flex gap-5">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse">
                <dt className="text-[12px] text-mute">{stat.label}</dt>
                <dd className="font-pixel text-[20px] leading-none font-bold">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div role="tablist" aria-label="Library" className="flex gap-1 border-b-2 border-black bg-plat px-3 pt-2">
        <button type="button" role="tab" aria-selected={tab === "saved"} onClick={() => setTab("saved")} className="mac-tab -mb-[2px] flex items-center gap-1.5">
          <BookmarkIcon size={14} filled={tab === "saved"} />
          Saved
        </button>
        <button type="button" role="tab" aria-selected={tab === "liked"} onClick={() => setTab("liked")} className="mac-tab -mb-[2px] flex items-center gap-1.5">
          <HeartIcon size={14} filled={tab === "liked"} />
          Liked
        </button>
      </div>

      <div className="mac-dither flex-1 bg-[#e9e9e9] p-3 sm:p-4">
        {items.length === 0 ? (
          <div className="mac-card mx-auto mt-6 flex max-w-sm flex-col items-center gap-3 p-5 text-center">
            <span className="grid size-12 place-items-center border-2 border-black bg-mac-yellow shadow-[2px_2px_0_#000]">
              {tab === "saved" ? <BookmarkIcon size={24} /> : <HeartIcon size={24} />}
            </span>
            <p className="font-pixel text-[17px] font-bold">{tab === "saved" ? "Nothing saved yet" : "Nothing liked yet"}</p>
            <p className="text-[13px] text-mute">
              {tab === "saved"
                ? "Tap the bookmark on any post to keep it here."
                : "Tap the heart, or double tap a cover, to like a post."}
            </p>
            <Link href="/" className="mac-btn">
              Browse the feed
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:gap-3">
            {items.map((item) => (
              <Tile
                key={item.id}
                item={item}
                removeLabel={tab === "saved" ? "Remove from Saved" : "Unlike"}
                onRemove={() =>
                  tab === "saved" ? libraryActions.toggleSave(item) : libraryActions.toggleLike(item)
                }
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
