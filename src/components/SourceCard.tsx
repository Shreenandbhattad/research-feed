"use client";

import { formatDate } from "@/lib/format";
import { SOURCE_STATUS_LABELS, SOURCE_TYPE_LABELS, type FeedItem } from "@/lib/feed/types";
import { ExpandableText } from "./ExpandableText";
import { PaperIcon } from "./icons";

const VISIBLE_AUTHORS = 4;
const VISIBLE_TOPICS = 4;

export function SourceCard({ item, compact = false }: { item: FeedItem; compact?: boolean }) {
  const date = formatDate(item.publishedAt);
  const names = item.authors.slice(0, VISIBLE_AUTHORS).map((author) => author.name).join(", ");
  const hiddenAuthors = item.authors.length - VISIBLE_AUTHORS;

  return (
    <article className="absolute inset-0 flex flex-col justify-center bg-gradient-to-b from-zinc-900 via-zinc-950 to-black">
      <div className={`flex flex-col gap-3 pl-5 pr-20 ${compact ? "py-6" : "pt-20 pb-36"}`}>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
          <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-black">
            {SOURCE_TYPE_LABELS[item.sourceType]}
          </span>
          <span className="rounded-full bg-white/15 px-2 py-0.5">{SOURCE_STATUS_LABELS[item.sourceStatus]}</span>
          {item.whyRecommended && <span className="text-white/65">{item.whyRecommended}</span>}
        </div>

        <h2
          className={`leading-tight font-bold text-balance ${compact ? "line-clamp-3 text-[18px]" : "text-[22px]"}`}
        >
          <a href={item.canonicalUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
            {item.title}
          </a>
        </h2>

        {names && (
          <p className="text-[13px] text-white/75">
            {names}
            {hiddenAuthors > 0 && ` and ${hiddenAuthors} more`}
          </p>
        )}

        {(item.publisher || date) && (
          <p className="flex flex-wrap gap-x-3 text-[12px] text-white/55">
            {item.publisher && <span>{item.publisher}</span>}
            {date && <time dateTime={item.publishedAt ?? undefined}>{date}</time>}
          </p>
        )}

        <ExpandableText text={item.summary} lines={compact ? 3 : 8} />

        {item.topics.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Topics">
            {item.topics.slice(0, VISIBLE_TOPICS).map((topic) => (
              <li key={topic} className="rounded-full px-2 py-0.5 text-[11px] text-white/70 ring-1 ring-white/20">
                {topic}
              </li>
            ))}
          </ul>
        )}

        <a
          href={item.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-black"
        >
          <PaperIcon size={16} />
          Read original
        </a>
      </div>
    </article>
  );
}
