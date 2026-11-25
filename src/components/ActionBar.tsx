"use client";

import { useCallback, useState } from "react";
import { formatCount } from "@/lib/format";
import type { FeedItem } from "@/lib/feed/types";
import { CaptionsIcon, CommentIcon, PaperIcon, ShareIcon, UpvoteIcon } from "./icons";

type Props = {
  item: FeedItem;
  /** Sideways mode: smaller buttons, no text labels except counts. */
  compact?: boolean;
  captionsOn: boolean;
  onToggleCaptions: () => void;
  onNotify: (message: string) => void;
};

const buttonClass =
  "flex flex-col items-center gap-1 text-[11px] font-semibold text-white drop-shadow focus-visible:outline-2 focus-visible:outline-white rounded-xl";
const bubbleClass =
  "grid size-10 place-items-center rounded-full bg-black/35 ring-1 ring-white/15 backdrop-blur transition active:scale-90";

/** Right-hand action column: upvotes, discussion, share, captions, read paper. */
export function ActionBar({ item, compact = false, captionsOn, onToggleCaptions, onNotify }: Props) {
  const bubble = compact ? bubbleClass.replace("size-10", "size-9") : bubbleClass;
  const label = (text: string) => (compact ? null : text);
  const [sharing, setSharing] = useState(false);
  const community = item.community;

  const share = useCallback(async () => {
    if (sharing) return;
    setSharing(true);
    const data = { title: item.title, text: item.title, url: item.canonicalUrl };
    try {
      if (typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare(data))) {
        await navigator.share(data);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(item.canonicalUrl);
        onNotify("Link copied");
      } else {
        window.prompt("Copy this link", item.canonicalUrl);
      }
    } catch (error) {
      // AbortError means the person closed the share sheet: not a failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        onNotify("Could not share this item");
      }
    } finally {
      setSharing(false);
    }
  }, [item.canonicalUrl, item.title, onNotify, sharing]);

  return (
    <nav
      className={`pointer-events-auto flex flex-col items-center ${compact ? "gap-2" : "gap-3"}`}
      aria-label="Item actions"
    >
      {community && (
        <a
          href={community.url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass}
          aria-label={`Upvote on ${community.name}${community.likes !== null ? ` (${community.likes} upvotes)` : ""}`}
        >
          <span className={bubble}>
            <UpvoteIcon size={22} />
          </span>
          {community.likes !== null ? formatCount(community.likes) : "Upvote"}
        </a>
      )}

      {community?.discussionUrl && (
        <a
          href={community.discussionUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass}
          aria-label={`Open discussion on ${community.name}${
            community.comments !== null ? ` (${community.comments} comments)` : ""
          }`}
        >
          <span className={bubble}>
            <CommentIcon size={20} />
          </span>
          {community.comments !== null ? formatCount(community.comments) : "Discuss"}
        </a>
      )}

      <button type="button" onClick={share} className={buttonClass} aria-label="Share">
        <span className={bubble}>
          <ShareIcon size={20} />
        </span>
        {label("Share")}
      </button>

      {item.explainer?.captions && (
        <button
          type="button"
          onClick={onToggleCaptions}
          className={buttonClass}
          aria-pressed={captionsOn}
          aria-label={captionsOn ? "Hide captions" : "Show captions"}
        >
          <span className={`${bubble} ${captionsOn ? "bg-white text-black" : ""}`}>
            <CaptionsIcon size={20} />
          </span>
          {label("CC")}
        </button>
      )}

      <a
        href={item.canonicalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass}
        aria-label="Read the original source"
      >
        <span className="grid size-10 place-items-center rounded-full bg-accent ring-1 ring-white/30 transition active:scale-90">
          <PaperIcon size={20} />
        </span>
        {label("Read")}
      </a>
    </nav>
  );
}
