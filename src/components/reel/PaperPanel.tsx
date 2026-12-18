"use client";

import { usePilot } from "@/lib/client/depth";
import { QuestionLinks } from "../feed/QuestionLinks";
import Link from "next/link";
import { taste, useTaste } from "@/lib/client/taste";
import { authorPath } from "@/lib/authors/path";
import { isBroadTopic, topicLabel } from "@/lib/feed/topics";
import { SOURCE_STATUS_LABELS, SOURCE_TYPE_LABELS, type FeedItem } from "@/lib/feed/types";
import { formatDate } from "@/lib/format";
import { PaperIcon } from "../icons";
import { ReadMore, SimilarLink } from "./ReadMore";

type Props = {
  item: FeedItem;
  underControls?: boolean;
};

const VISIBLE_AUTHORS = 8;

export function PaperPanel({ item, underControls = true }: Props) {
  const profile = useTaste();
  const pilot = usePilot(item.id);
  const topics = item.topics.filter((topic) => !isBroadTopic(topic)).slice(0, 6);
  const date = formatDate(item.publishedAt);
  const source = [item.publisher, date].filter(Boolean).join(" · ");

  return (
    <aside
      aria-label={`About ${item.title}`}
      className={`pointer-events-auto flex h-full flex-col gap-3 overflow-y-auto overscroll-contain bg-plat px-4 pb-4 text-black ${underControls ? "pt-14" : "pt-4"}`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mac-chip font-bold">{SOURCE_TYPE_LABELS[item.sourceType]}</span>
        <span className="mac-chip">{SOURCE_STATUS_LABELS[item.sourceStatus]}</span>
        {item.whyRecommended && <span className="mac-chip bg-mac-yellow">{item.whyRecommended}</span>}
      </div>

      <h2 className="text-[19px] leading-tight font-bold text-balance">{item.title}</h2>
      {source && <p className="text-[13px] text-mute">{source}</p>}

      {item.authors.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Authors">
          {item.authors.slice(0, VISIBLE_AUTHORS).map((author, index) => (
            <li key={`${author.name}-${index}`}>
              <Link
                href={authorPath(author.name)}
                title={author.affiliation ?? undefined}
                className="block border border-black bg-white px-1.5 text-[13px] font-semibold shadow-[1px_1px_0_#000] hover:bg-mac-yellow"
              >
                {author.name}
              </Link>
            </li>
          ))}
          {item.authors.length > VISIBLE_AUTHORS && (
            <li className="px-1 text-[13px] text-mute">+{item.authors.length - VISIBLE_AUTHORS} more</li>
          )}
        </ul>
      )}

      <p className="text-[14px] leading-relaxed whitespace-pre-line">{pilot?.start.answer ?? item.summary}</p>
      {pilot && <QuestionLinks pilot={pilot} />}
      <ReadMore item={item} />

      {topics.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Topics">
          {topics.map((topic) => {
            const following = profile.anchors.some((anchor) => anchor.id === `topic:${topic}`);
            return (
              <button
                key={topic}
                type="button"
                aria-pressed={following}
                onClick={() => (following ? taste.unfollowTopic(topic) : taste.followTopic(topic))}
                className={`mac-chip ${following ? "bg-black text-white" : "hover:bg-black hover:text-white"}`}
                title={following ? "Stop following this topic" : "Follow this topic"}
              >
                #{topicLabel(topic)}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-auto flex flex-wrap gap-2">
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
        <SimilarLink item={item} />
      </div>
    </aside>
  );
}
