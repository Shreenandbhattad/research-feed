"use client";

import { useCallback, useState } from "react";
import { libraryActions, useLibrary } from "@/lib/client/library";
import { formatCount } from "@/lib/format";
import type { FeedItem } from "@/lib/feed/types";
import { BookmarkIcon, CaptionsIcon, CommentIcon, HeartIcon, PaperIcon, ShareIcon } from "./icons";

type Props = {
  item: FeedItem;
  /** Sideways mode: smaller buttons, no text labels except counts. */
  compact?: boolean;
  captionsOn: boolean;
  onToggleCaptions: () => void;
  onNotify: (message: string) => void;
};

const buttonClass =
  "flex flex-col items-center gap-1 font-pixel text-[12px] font-semibold text-white [text-shadow:1px_1px_0_#000] focus-visible:outline-2 focus-visible:outline-white";
const bubbleClass =
  "grid size-10 place-items-center rounded-[8px] border-2 border-black bg-white text-black shadow-[2px_2px_0_#000] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none";

/** Right-hand action column: upvotes, discussion, share, captions, read paper. */
export function ActionBar({ item, compact = false, captionsOn, onToggleCaptions, onNotify }: Props) {
  const bubble = compact ? bubbleClass.replace("size-10", "size-9") : bubbleClass;
  const label = (text: string) => (compact ? null : text);
  const [sharing, setSharing] = useState(false);
  const community = item.community;
  const { liked, saved } = useLibrary();
  const isLiked = item.id in liked;
  const isSaved = item.id in saved;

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
      <button
        type="button"
        onClick={() => libraryActions.toggleLike(item)}
        className={buttonClass}
        aria-pressed={isLiked}
        aria-label={isLiked ? "Unlike" : "Like"}
      >
        <span className={`${bubble} ${isLiked ? "!bg-mac-red !text-white" : ""}`}>
          <HeartIcon size={22} filled={isLiked} />
        </span>
        {label(isLiked ? "Liked" : "Like")}
      </button>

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

      <button
        type="button"
        onClick={() => {
          libraryActions.toggleSave(item);
          onNotify(isSaved ? "Removed from Saved" : "Saved");
        }}
        className={buttonClass}
        aria-pressed={isSaved}
        aria-label={isSaved ? "Remove from Saved" : "Save"}
      >
        <span className={`${bubble} ${isSaved ? "!bg-mac-yellow" : ""}`}>
          <BookmarkIcon size={20} filled={isSaved} />
        </span>
        {label("Save")}
      </button>

      {item.explainer?.captions && (
        <button
          type="button"
          onClick={onToggleCaptions}
          className={buttonClass}
          aria-pressed={captionsOn}
          aria-label={captionsOn ? "Hide captions" : "Show captions"}
        >
          <span className={`${bubble} ${captionsOn ? "!bg-black !text-white" : ""}`}>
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
        <span className={`${bubble} !bg-mac-cyan`}>
          <PaperIcon size={20} />
        </span>
        {label("Read")}
      </a>
    </nav>
  );
}
