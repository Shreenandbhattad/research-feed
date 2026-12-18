"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useCommentCount } from "@/lib/client/discuss";
import { watchImpression } from "@/lib/client/impressions";
import { libraryActions, useLibraryFlags } from "@/lib/client/library";
import { taste } from "@/lib/client/taste";
import { authorPath } from "@/lib/authors/path";
import { trailPath } from "@/lib/feed/similar-path";
import { discussPath } from "@/lib/discuss/format";
import { isBroadTopic, topicLabel } from "@/lib/feed/topics";
import { SOURCE_STATUS_LABELS, type FeedItem } from "@/lib/feed/types";
import { formatCount, formatDate } from "@/lib/format";
import { initials, pickColor } from "@/lib/palette";
import { ExpandableText } from "../ExpandableText";
import { useToast } from "../desktop/Toast";
import { BookmarkIcon, BubbleIcon, CloseIcon, HeartIcon, PaperIcon, PlayIcon, SendIcon } from "../icons";
import { ShareSheet } from "../social/ShareSheet";
import { FeedbackMenu } from "./FeedbackMenu";
import { Cover } from "./Cover";
import { FeatureCover } from "./FeatureCover";
import { useDepth, usePilot } from "@/lib/client/depth";
import { FilmCover, QuestionLinks } from "./QuestionLinks";
import { featureFor } from "@/lib/feed/opening";

const DOUBLE_TAP_MS = 320;
const VISIBLE_TOPICS = 3;

type Props = {
  item: FeedItem;
  onTopic: (topic: string) => void;
};

function byline(item: FeedItem): { name: string; detail: string } {
  const first = item.authors[0]?.name?.split(" | ")[0];
  if (!first) return { name: item.publisher ?? item.origin.label, detail: "" };
  const others = item.authors.length - 1;
  return { name: first, detail: others > 0 ? `and ${others} other${others === 1 ? "" : "s"}` : "" };
}

export const PostCard = memo(function PostCard({ item, onTopic }: Props) {
  const { liked: isLiked, saved: isSaved } = useLibraryFlags(item.id);
  const cardRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const card = cardRef.current;
    return card ? watchImpression(card, item.id) : undefined;
  }, [item.id]);
  const notify = useToast();
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const author = byline(item);
  const pilot = usePilot(item.id);
  const { level } = useDepth();
  const feature = item.explainer ? undefined : featureFor(item.id);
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
    taste.signal("hide", item);
    notify("Post hidden. Bring it back from Settings.");
  }, [item, notify]);

  const [sharing, setSharing] = useState(false);
  const comments = useCommentCount(item.id);
  const share = () => setSharing(true);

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
    <article
      ref={cardRef}
      className={"story-card mac-card overflow-hidden [contain-intrinsic-size:auto_560px] [content-visibility:auto]" + (pilot ? " story-pilot" : "")}
      aria-label={item.title}
    >
      <header className="flex items-center gap-3 border-b-2 border-black px-3 py-2">
        <span
          aria-hidden="true"
          className="grid size-9 flex-none place-items-center border-2 border-black text-[13px] font-bold text-white shadow-[2px_2px_0_#000]"
          style={{ backgroundColor: pickColor(author.name, 2), textShadow: "1px 1px 0 #000" }}
        >
          {initials(author.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] leading-tight font-semibold">
            {item.authors[0] ? (
              <Link href={authorPath(item.authors[0].name)} className="hover:underline">
                {author.name}
              </Link>
            ) : (
              author.name
            )}{" "}
            <span className="font-sans text-[13px] font-normal text-mute">{author.detail}</span>
          </p>
          <p className="flex gap-2 truncate text-[13px] text-mute">
            {pilot ? <a href={item.canonicalUrl} title={item.title} target="_blank" rel="noopener noreferrer" className="underline">{item.publisher} ↗</a>
              : item.publisher && <span>{item.publisher}</span>}
            {date && <time dateTime={item.publishedAt ?? undefined}>{date}</time>}
          </p>
        </div>
        <FeedbackMenu item={item} notify={notify} />
        <button type="button" onClick={hide} className="mac-icon-btn" aria-label="Hide this post">
          <CloseIcon size={16} />
        </button>
      </header>

      {pilot ? (
        <>
          <FilmCover pilot={pilot} />
          <div className="story-text grid gap-1 px-3 pt-3">
            <p className="text-[15px] leading-snug">{pilot.start.answer}</p>
            <QuestionLinks pilot={pilot} />
          </div>
        </>
      ) : item.explainer ? (
        <Link
          href={`/reels?start=${encodeURIComponent(item.id)}`}
          className={`group relative block border-b-2 border-black bg-black ${item.explainer.vertical ? "aspect-[4/5]" : "aspect-video"}`}
          aria-label={`Watch the video explainer for ${item.title}`}
        >
          {poster ? (
            <Image src={poster} alt="" fill sizes="(max-width: 640px) 100vw, 560px" className={item.explainer.vertical ? "object-contain" : "object-cover"} />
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
        <div className="relative h-[150px] border-b-2 border-black select-none" onClick={onCoverTap}>
          {feature ? <FeatureCover feature={feature} /> : <Cover item={item} />}
          {burst > 0 && (
            <span
              key={burst}
              aria-hidden="true"
              className="animate-pop pointer-events-none absolute top-1/2 left-1/2 text-mac-red"
            >
              <HeartIcon filled size={104} strokeWidth={1.5} className="drop-shadow-[4px_4px_0_#000]" />
            </span>
          )}
        </div>
      )}

      <div className="story-actions flex items-center gap-1 px-1.5 pt-1.5">
        <button
          type="button"
          onClick={like}
          className="mac-icon-btn"
          aria-pressed={isLiked}
          aria-label={isLiked ? "Unlike" : "Like"}
        >
          <HeartIcon size={24} filled={isLiked} className={isLiked ? "text-mac-red" : ""} />
        </button>
        <Link
          href={discussPath(item.id)}
          className="mac-icon-btn flex items-center gap-1"
          aria-label={`Discuss${comments ? ` (${comments} comments)` : ""}`}
        >
          <BubbleIcon size={23} />
          {comments ? <span className="text-[13px] font-bold">{formatCount(comments)}</span> : null}
        </Link>
        {sharing && <ShareSheet item={item} onClose={() => setSharing(false)} notify={notify} />}
        <button type="button" onClick={share} className="mac-icon-btn" aria-label="Share">
          <SendIcon size={23} />
        </button>
        {pilot && <Link prefetch={false} href={trailPath(item.id)} className="story-trail">Research trail ↗</Link>}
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

      <div className="story-info flex flex-col gap-2 px-3 pt-1 pb-3">
        {(item.community?.likes != null || isLiked) && (
          <p className="text-[15px] font-semibold">
            {item.community?.likes != null && `${formatCount(item.community.likes)} upvotes on ${item.community.name}`}
            {isLiked && <span className="ml-2 bg-mac-red px-1.5 text-white">Liked</span>}
          </p>
        )}

        {!pilot && (item.explainer || feature) && <h2 className="text-[15px] leading-snug font-bold text-balance">{item.title}</h2>}
        {!pilot && <ExpandableText text={level === "deep" ? item.details || item.summary : feature?.intro ?? item.summary} lines={level === "deep" ? 6 : level === "quick" ? 2 : 3} tone="dark" />}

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

        <div className="mt-1 flex flex-wrap gap-2">
          <a
            href={item.canonicalUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => taste.signal("open", item)}
            className="mac-btn w-fit"
          >
            <PaperIcon size={16} />
            Read original
          </a>
          <Link prefetch={false} href={trailPath(item.id)} className="mac-btn">Research trail ↗</Link>
        </div>
      </div>
    </article>
  );
});
