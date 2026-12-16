"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { FeedItem } from "@/lib/feed/types";
import { similarPath } from "@/lib/feed/similar-path";

export function readMoreText(item: FeedItem): string | null {
  const details = item.details?.trim();
  return details && details !== item.summary.trim() ? details : null;
}

type Props = {
  item: FeedItem;
  onDark?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function ReadMore({ item, onDark = false, onOpenChange }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const text = readMoreText(item);
  if (!text) return null;
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          setOpen(!open);
          onOpenChange?.(!open);
        }}
        className={`w-fit text-[13px] font-semibold underline ${onDark ? "text-white [text-shadow:0_1px_2px_rgba(0,0,0,.6)]" : ""}`}
      >
        {open ? "Hide summary" : "Read summary"}
      </button>
      {open && (
        <p
          id={id}
          className={`text-[14px] leading-relaxed whitespace-pre-line ${
            onDark
              ? "max-h-[38dvh] overflow-y-auto overscroll-contain border-2 border-black bg-white/95 p-2 text-black shadow-[2px_2px_0_#000]"
              : "border-l-2 border-black pl-3"
          }`}
        >
          {text}
        </p>
      )}
    </div>
  );
}

export function SimilarLink({ item, className = "mac-btn w-fit" }: { item: FeedItem; className?: string }) {
  if (!item.explainer) return null;
  return (
    <Link href={similarPath(item.id)} className={className} title="Explore reels on papers like this one">
      Similar reels
    </Link>
  );
}
