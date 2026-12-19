"use client";

import Link from "next/link";
import type { FeedItem } from "@/lib/feed/types";
import { useEffect, useRef, useState } from "react";
import { useDepth, usePilot } from "@/lib/client/depth";
import { useLibrary } from "@/lib/client/library";
import { questionPath } from "@/lib/pilot";
import { trailPath } from "@/lib/feed/similar-path";
import { topicLabel } from "@/lib/feed/topics";

export const fields = [
  "AI", "Anthropology", "Archaeology", "Architecture", "Art", "Biology", "Chemistry", "Cities",
  "Climate", "Culture", "Ecology", "Economics", "Education", "Energy", "Engineering", "Environment",
  "Finance", "Food", "Geography", "Geology", "Health", "History", "Linguistics", "Literature",
  "Mathematics", "Medicine", "Music", "Neuroscience", "Philosophy", "Physics", "Politics",
  "Psychology", "Society", "Sociology", "Space",
];

type Props = { posts: FeedItem[]; active: boolean; explore: (post: FeedItem) => void };

// Observe the reading line in the feed rather than listening to every scroll.
export function Discovery({ posts, active, explore }: Props) {
  const aside = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState("");
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const screen = window.matchMedia("(min-width: 1020px)");
    const resize = () => setWide(screen.matches);
    resize();
    screen.addEventListener("change", resize);
    return () => screen.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    const root = aside.current?.closest(".mac-body");
    if (!root || !active || !wide) return;
    const line = Math.round(root.clientHeight * 0.38);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(entry.target.getAttribute("data-story") || "");
        }
      },
      { root, rootMargin: "-" + line + "px 0px -" + (root.clientHeight - line - 12) + "px 0px" },
    );
    root.querySelectorAll(".story-card[data-story]").forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [posts, active, wide]);
  const item = posts.find((p) => p.id === current) || posts[0];
  return (
    <aside ref={aside} className="discovery" aria-label="Related reading">
      {wide && active && item && <Reading key={item.id} item={item} explore={explore} />}
    </aside>
  );
}

function Reading({ item, explore }: { item: FeedItem; explore: Props["explore"] }) {
  const pilot = usePilot(item);
  const [related, setRelated] = useState<FeedItem[]>([]);
  const { hiddenSet } = useLibrary();
  const { level } = useDepth();
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/discover?" + new URLSearchParams({ from: item.id, level }), {
          signal: controller.signal,
        });
        if (response.ok) {
          const data = (await response.json()) as { items: FeedItem[] };
          if (!controller.signal.aborted) setRelated(data.items);
        }
      } catch {
        /* Source and question links remain available offline. */
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [item.id, level]);
  const picks = related.filter((p) => !hiddenSet.has(p.id) && p.id !== item.id).slice(0, 3);
  return (
    <div className="reading-context">
      <section>
        <p className="context-kicker">
          {pilot?.topic || (item.topics[0] ? topicLabel(item.topics[0]) : "Source")}
        </p>
        <h2 className="line-clamp-5">{pilot?.start.limit || item.title}</h2>
        <a className="context-source" href={item.canonicalUrl} target="_blank" rel="noopener noreferrer">
          {item.publisher || "Original source"} ↗
        </a>
        {pilot && pilot.study.url !== item.canonicalUrl && (
          <a className="context-source" href={pilot.study.url} target="_blank" rel="noopener noreferrer">
            {pilot.study.label} ↗
          </a>
        )}
      </section>
      {pilot && (
        <section>
          <h3>Go deeper</h3>
          {pilot.branches.slice(0, 2).map((q) => (
            <Link key={q.key} href={questionPath(pilot, q)} className="context-link">
              {q.question} →
            </Link>
          ))}
        </section>
      )}
      <section>
        {picks.length > 0 && <h3>Related reading</h3>}
        {picks.map((p) => (
          <Link key={p.id} href={trailPath(p.id, [item.id])} prefetch={false} className="context-pick">
            <span className="line-clamp-2">{p.title}</span>
            <small>
              {p.publisher || p.origin.label} · {p.explainer ? "Reel" : p.sourceType}
            </small>
          </Link>
        ))}
        <button className="context-link" onClick={() => explore(item)}>
          More like this →
        </button>
      </section>
    </div>
  );
}
