"use client";

import { useState } from "react";
import { formatCount } from "@/lib/format";
import { SOURCE_TYPE_LABELS, type FeedItem } from "@/lib/feed/types";
import { ExpandableText } from "./ExpandableText";
import { EyeIcon, SparkIcon } from "./icons";

const VISIBLE_AUTHORS = 3;

/** Bottom-left caption: rank, title, author tags, explainer badge and summary. */
type Props = {
  item: FeedItem;
  compact?: boolean;
  collapsed?: boolean;
  onExpand?: () => void;
};

export function Overlay({ item, compact = false, collapsed = false, onExpand }: Props) {
  const [showAllAuthors, setShowAllAuthors] = useState(false);
  const visible = compact ? 2 : VISIBLE_AUTHORS;
  const authors = showAllAuthors ? item.authors : item.authors.slice(0, visible);
  const hiddenAuthors = item.authors.length - visible;

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onExpand}
        aria-label={`Show details for ${item.title}`}
        className="reel-collapse pointer-events-auto flex max-w-full items-center gap-2 border-2 border-black bg-white/90 px-2 py-1 text-left text-black shadow-[2px_2px_0_#000]"
      >
        <span className="min-w-0 truncate font-pixel text-[13px] font-bold">{item.title}</span>
        <span className="flex-none font-pixel text-[12px] font-semibold underline">More</span>
      </button>
    );
  }

  return (
    <div className="reel-collapse pointer-events-auto flex flex-col gap-2 pr-2">
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
        <span className="mac-chip font-bold">{SOURCE_TYPE_LABELS[item.sourceType]}</span>
        {item.whyRecommended && <span className="mac-chip bg-mac-yellow">{item.whyRecommended}</span>}
        {item.explainer && (
          <span className="mac-chip inline-flex items-center gap-1 bg-mac-pink">
            <SparkIcon size={11} />
            Video explainer
          </span>
        )}
        {item.community?.views != null && (
          <span className="inline-flex items-center gap-1 font-pixel text-[12px] text-white [text-shadow:1px_1px_0_#000]">
            <EyeIcon size={12} />
            {formatCount(item.community.views)} views
          </span>
        )}
      </div>

      <h2
        className={`font-pixel leading-tight font-bold text-balance [text-shadow:2px_2px_0_#000] ${compact ? "line-clamp-2 text-[16px]" : "text-[19px]"}`}
      >
        <a href={item.canonicalUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
          {item.title}
        </a>
      </h2>

      {item.authors.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Authors">
          {authors.map((author, index) => (
            <li key={`${author.name}-${index}`}>
              {author.profileUrl ? (
                <a
                  href={author.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={author.affiliation ?? undefined}
                  className="block border border-black bg-white px-1.5 text-[12px] font-semibold text-black shadow-[1px_1px_0_#000] hover:bg-mac-yellow"
                >
                  @{author.name}
                </a>
              ) : (
                <span
                  title={author.affiliation ?? undefined}
                  className="block border border-black bg-plat px-1.5 text-[12px] text-black shadow-[1px_1px_0_#000]"
                >
                  {author.name}
                </span>
              )}
            </li>
          ))}
          {hiddenAuthors > 0 && (
            <li>
              <button
                type="button"
                onClick={() => setShowAllAuthors((value) => !value)}
                className="px-1.5 font-pixel text-[12px] font-semibold text-white [text-shadow:1px_1px_0_#000] hover:underline"
              >
                {showAllAuthors ? "show less" : `+${hiddenAuthors} more`}
              </button>
            </li>
          )}
        </ul>
      )}

      {!compact && <ExpandableText text={item.summary} lines={2} />}
    </div>
  );
}
