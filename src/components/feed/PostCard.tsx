"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useCallback, useRef, useState } from "react";
import { libraryActions, useLibrary } from "@/lib/client/library";
import { isBroadTopic, topicLabel } from "@/lib/feed/topics";
import { SOURCE_STATUS_LABELS, type FeedItem } from "@/lib/feed/types";
import { formatCount, formatDate } from "@/lib/format";
import { initials, pickColor } from "@/lib/palette";
import { ExpandableText } from "../ExpandableText";
import { useToast } from "../desktop/Toast";
import { BookmarkIcon, BubbleIcon, CloseIcon, HeartIcon, PaperIcon, PlayIcon, SendIcon } from "../icons";
import { Cover } from "./Cover";

const DOUBLE_TAP_MS = 320;
const VISIBLE_TOPICS = 3;

type Props = {
  item: FeedItem;
  onTopic: (topic: string) => void;
};

function byline(item: FeedItem): { name: string; detail: string } {
  const first = item.authors[0]?.name;
  if (!first) return { name: item.publisher ?? item.origin.label, detail: "" };
  const others = item.authors.length - 1;
  return { name: first, detail: others > 0 ? `and ${others} other${others === 1 ? "" : "s"}` : "" };
}

export const PostCard = memo(function PostCard({ item, onTopic }: Props) {
  const { liked, saved } = useLibrary();
  const notify = useToast();
  const isLiked = item.id in liked;
  const isSaved = item.id in saved;
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const author = byline(item);
  const date = formatDate(item.publishedAt);
  const poster = item.explainer?.poster ?? item.thumbnailUrl;

  const like = useCallback(() => {
    libraryActions.toggleLike(item);
  }, [item]);

  const save = useCallback(() => {
    libraryActions.toggleSave(item);
    notify(isSaved ? "Removed from Saved" : "Saved. Find it in the Saved app.");
  }, [item, isSaved, notify]);

  const hide = useCallback(() => {
    libraryActions.hide(item.id);
    notify("Post hidden. Bring it back from Settings.");
  }, [item.id, notify]);

  const share = useCallback(async () => {
    const data = { title: item.title, url: item.canonicalUrl };
    try {
      if (typeof navigator.share === "function") {
        await navigator.share(data);
      } else {
        await navigator.clipboard.writeText(item.canonicalUrl);
        notify("Link copied");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) notify("Could not share this post");
    }
  }, [item.canonicalUrl, item.title, notify]);

  const onCoverTap = () => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      if (!isLiked) libraryActions.toggleLike(item);
      setBurst((value) => value + 1);
      lastTap.current = 0;
    } else {
      lastTap.current = now;
    }
  };

  return (
    <article className="mac-card overflow-hidden" aria-label={item.title}>
      <header className="flex items-center gap-3 border-b-2 border-black px-3 py-2">
        <span
          aria-hidden="true"
          className="grid size-9 flex-none place-items-center border-2 border-black font-pixel text-[13px] font-bold text-white shadow-[2px_2px_0_#000]"
          style={{ backgroundColor: pickColor(author.name, 2), textShadow: "1px 1px 0 #000" }}
        >
          {initials(author.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-pixel text-[15px] leading-tight font-semibold">
            {author.name} <span className="font-sans text-[12px] font-normal text-mute">{author.detail}</span>
          </p>
          <p className="flex gap-2 truncate text-[12px] text-mute">
            {item.publisher && <span>{item.publisher}</span>}
            {date && <time dateTime={item.publishedAt ?? undefined}>{date}</time>}
          </p>
        </div>
        <button type="button" onClick={hide} className="mac-icon-btn" aria-label="Hide this post">
          <CloseIcon size={16} />
        </button>
      </header>

      {item.explainer ? (
        <Link
          href={`/reels?start=${encodeURIComponent(item.id)}`}
          className="group relative block aspect-video border-b-2 border-black bg-black"
          aria-label={`Watch the video explainer for ${item.title}`}
        >
          {poster ? (
            <Image src={poster} alt="" fill sizes="(max-width: 640px) 100vw, 560px" className="object-cover" />
          ) : (
            <Cover item={item} compact />
          )}
          <span className="mac-scanlines absolute inset-0" aria-hidden="true" />
          <span className="mac-chip absolute top-2 left-2 bg-mac-yellow font-bold">Reel</span>
          <span className="absolute top-1/2 left-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[8px] border-2 border-black bg-white shadow-[3px_3px_0_#000] transition group-hover:bg-mac-yellow group-active:translate-x-[calc(-50%+2px)] group-active:shadow-none">
            <PlayIcon size={26} />
          </span>
        </Link>
      ) : (
        <div className="relative aspect-square border-b-2 border-black select-none" onClick={onCoverTap}>
          <Cover item={item} />
          {item.reel && (
            <Link
              href={`/reels?mode=sandbox&start=${encodeURIComponent(item.id)}`}
              onClick={(event) => event.stopPropagation()}
              className="absolute top-5 right-3 flex items-center gap-1.5 rounded-[7px] border-2 border-black bg-white px-2.5 py-1 font-pixel text-[13px] font-bold shadow-[2px_2px_0_#000] hover:bg-mac-yellow active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
              aria-label={`Watch the reel for ${item.title}`}
            >
              <PlayIcon size={14} />
              Watch reel
            </Link>
          )}
          {burst > 0 && (
            <span key={burst} aria-hidden="true" className="animate-pop pointer-events-none absolute top-1/2 left-1/2 text-mac-red">
              <HeartIcon filled size={104} strokeWidth={1.5} className="drop-shadow-[4px_4px_0_#000]" />
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-1 px-1.5 pt-1.5">
        <button
          type="button"
          onClick={like}
          className="mac-icon-btn"
          aria-pressed={isLiked}
          aria-label={isLiked ? "Unlike" : "Like"}
        >
          <HeartIcon size={24} filled={isLiked} className={isLiked ? "text-mac-red" : ""} />
        </button>
        {item.community?.discussionUrl && (
          <a
            href={item.community.discussionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mac-icon-btn"
            aria-label={`Discuss on ${item.community.name}`}
          >
            <BubbleIcon size={23} />
          </a>
        )}
        <button type="button" onClick={share} className="mac-icon-btn" aria-label="Share">
          <SendIcon size={23} />
        </button>
        <button
          type="button"
          onClick={save}
          className="mac-icon-btn ml-auto"
          aria-pressed={isSaved}
          aria-label={isSaved ? "Remove from Saved" : "Save"}
        >
          <BookmarkIcon size={23} filled={isSaved} />
        </button>
      </div>

      <div className="flex flex-col gap-2 px-3 pt-1 pb-3">
        {(item.community?.likes != null || isLiked) && (
          <p className="font-pixel text-[15px] font-semibold">
            {item.community?.likes != null && `${formatCount(item.community.likes)} upvotes on ${item.community.name}`}
            {isLiked && <span className="ml-2 bg-mac-red px-1.5 text-white">Liked</span>}
          </p>
        )}

        {item.explainer && <h2 className="text-[15px] leading-snug font-bold text-balance">{item.title}</h2>}
        <ExpandableText text={item.summary} lines={3} tone="dark" />

        <div className="flex flex-wrap items-center gap-1.5">
          {item.whyRecommended && <span className="mac-chip bg-mac-yellow">{item.whyRecommended}</span>}
          <span className="mac-chip">{SOURCE_STATUS_LABELS[item.sourceStatus]}</span>
          {item.topics
            .filter((topic) => !isBroadTopic(topic))
            .slice(0, VISIBLE_TOPICS)
            .map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => onTopic(topic)}
                className="mac-chip hover:bg-black hover:text-white"
              >
                #{topicLabel(topic)}
              </button>
            ))}
        </div>

        <a href={item.canonicalUrl} target="_blank" rel="noopener noreferrer" className="mac-btn mt-1 w-fit">
          <PaperIcon size={16} />
          Read original
        </a>
      </div>
    </article>
  );
});
