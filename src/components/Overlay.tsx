"use client";

import { usePilot } from "@/lib/client/depth";
import { questionPath } from "@/lib/pilot";
import Link from "next/link";
import { useState } from "react";
import { authorPath } from "@/lib/authors/path";
import { trailPath } from "@/lib/feed/similar-path";
import { formatCount } from "@/lib/format";
import { SOURCE_TYPE_LABELS, type FeedItem } from "@/lib/feed/types";
import { ExpandableText } from "./ExpandableText";
import { EyeIcon, SparkIcon } from "./icons";
import { ReadMore, SimilarLink } from "./reel/ReadMore";

const VISIBLE_AUTHORS = 3;

/** Bottom-left caption: rank, title, author tags, explainer badge and summary. */
type Props = {
  item: FeedItem;
  compact?: boolean;
  collapsed?: boolean;
  onExpand?: () => void;
  onHold?: (held: boolean) => void;
};

export function Overlay({ item, compact = false, collapsed = false, onExpand, onHold }: Props) {
  const [showAllAuthors, setShowAllAuthors] = useState(false);
  const visible = compact ? 2 : VISIBLE_AUTHORS;
  const authors = showAllAuthors ? item.authors : item.authors.slice(0, visible);
  const hiddenAuthors = item.authors.length - visible;

  const pilot = usePilot(item.id);
  if (collapsed) {
    return (
      <div className="reel-brief pointer-events-auto flex flex-col items-start gap-1.5">
        {pilot ? (
          <div className="flex flex-wrap gap-2 text-black">
            <Link className="mac-chip font-bold" style={{ backgroundColor: pilot.color }} href={questionPath(pilot)}>Explore this question</Link>
            <Link className="mac-chip bg-white font-bold" href={questionPath(pilot, pilot.call)}>Make a call ↗</Link>
          </div>
        ) : item.explainer?.vertical && (
          <Link prefetch={false} href={trailPath(item.id)} className="mac-chip bg-mac-yellow font-bold">
            Research trail ↗
          </Link>
        )}
      <button
        type="button"
        onClick={onExpand}
        aria-label={`Show details for ${item.title}`}
        className="reel-collapse pointer-events-auto flex max-w-full items-center gap-2 border-2 border-black bg-white/90 px-2 py-1 text-left text-black shadow-[2px_2px_0_#000]"
      >
        <span className="min-w-0 truncate text-[13px] font-bold">{pilot ? item.publisher + " · " + pilot.topic : item.title}</span>
        <span className="flex-none text-[13px] font-semibold underline">More</span>
      </button>
      </div>
    );
  }

  return (
    <div className="reel-collapse pointer-events-auto flex flex-col gap-2 pr-2">
      <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium">
        <span className="mac-chip font-bold">{SOURCE_TYPE_LABELS[item.sourceType]}</span>
        {item.whyRecommended && <span className="mac-chip bg-mac-yellow">{item.whyRecommended}</span>}
        {item.explainer && (
          <span className="mac-chip inline-flex items-center gap-1 bg-mac-pink">
            <SparkIcon size={11} />
            Video explainer
          </span>
        )}
        {item.community?.views != null && (
          <span className="inline-flex items-center gap-1 text-[13px] text-white [text-shadow:0_1px_2px_rgba(0,0,0,.6)]">
            <EyeIcon size={12} />
            {formatCount(item.community.views)} views
          </span>
        )}
      </div>

      <h2
        className={`leading-tight font-bold text-balance [text-shadow:0_1px_3px_rgba(0,0,0,.65)] ${compact ? "line-clamp-2 text-[16px]" : "text-[19px]"}`}
      >
        <a href={item.canonicalUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
          {item.title}
        </a>
      </h2>

      {item.authors.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Authors">
          {authors.map((author, index) => (
            <li key={`${author.name}-${index}`}>
              <Link
                href={authorPath(author.name)}
                title={author.affiliation ?? undefined}
                className="block border border-black bg-white px-1.5 text-[13px] font-semibold text-black shadow-[1px_1px_0_#000] hover:bg-mac-yellow"
              >
                {author.name}
              </Link>
            </li>
          ))}
          {hiddenAuthors > 0 && (
            <li>
              <button
                type="button"
                onClick={() => setShowAllAuthors((value) => !value)}
                className="px-1.5 text-[13px] font-semibold text-white [text-shadow:0_1px_2px_rgba(0,0,0,.6)] hover:underline"
              >
                {showAllAuthors ? "show less" : `+${hiddenAuthors} more`}
              </button>
            </li>
          )}
        </ul>
      )}

      {!compact && <ExpandableText text={pilot?.start.answer ?? item.summary} lines={2} />}
      <div className="flex flex-wrap items-start gap-3">
        <ReadMore item={item} onDark onOpenChange={onHold} />
        <SimilarLink
          item={item}
          className="w-fit text-[13px] font-semibold text-white underline [text-shadow:0_1px_2px_rgba(0,0,0,.6)]"
        />
      </div>
    </div>
  );
}
