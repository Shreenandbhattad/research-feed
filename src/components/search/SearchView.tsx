"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SOURCE_TYPE_LABELS } from "@/lib/feed/types";
import { trailPath } from "@/lib/feed/similar-path";
import type { SearchHit } from "@/lib/reco/search";
import { PeopleView } from "../social/PeopleView";
import { ChevronIcon, ReelsIcon } from "../icons";

export type SearchTab = "posts" | "people";

const DELAY_MS = 300;

async function findPosts(query: string, signal: AbortSignal): Promise<SearchHit[]> {
  const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal });
  if (!response.ok) return [];
  const body = (await response.json().catch(() => null)) as { results?: SearchHit[] } | null;
  return body?.results ?? [];
}

function hitHref(hit: SearchHit): string {
  return hit.video ? `/reels?start=${encodeURIComponent(hit.id)}` : trailPath(hit.id);
}

function PostResults({ query }: { query: string }) {
  const term = query.trim();
  const [found, setFound] = useState<{ term: string; hits: SearchHit[] } | null>(null);

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      findPosts(term, controller.signal)
        .then((hits) => setFound({ term, hits }))
        .catch(() => {});
    }, DELAY_MS);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [term]);

  if (term.length < 2) {
    return <p className="text-[13px] text-mute">Search papers and articles by title, topic or author.</p>;
  }
  if (found?.term !== term) return <p className="text-[13px] text-mute">Searching...</p>;
  if (found.hits.length === 0) {
    return (
      <div className="text-[13px]">
        <p className="text-mute">Nothing in the feed matches that yet.</p>
        <Link href="/studio" className="mac-btn mt-3">
          Make a reel from a link
        </Link>
      </div>
    );
  }
  return (
    <ul className="divide-y-2 divide-dotted divide-black border-2 border-black">
      {found.hits.map((hit) => (
        <li key={hit.id}>
          <Link href={hitHref(hit)} className="group flex items-center gap-3 bg-white px-3 py-2.5 hover:bg-black hover:text-white">
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] leading-snug font-semibold">{hit.title}</span>
              <span className="mt-0.5 block truncate text-[13px] text-mute group-hover:text-white/70">
                {[SOURCE_TYPE_LABELS[hit.sourceType], hit.authors.join(", "), hit.publisher, hit.year].filter(Boolean).join(" · ")}
              </span>
            </span>
            {hit.video && (
              <span className="mac-chip flex flex-none items-center gap-1 group-hover:bg-white group-hover:text-black">
                <ReelsIcon size={12} />
                Reel
              </span>
            )}
            <ChevronIcon size={16} className="flex-none" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function SearchView({ initialTab, initialQuery }: { initialTab: SearchTab; initialQuery: string }) {
  const [tab, setTab] = useState<SearchTab>(initialTab);
  const [query, setQuery] = useState(initialQuery);

  const choose = (next: SearchTab) => {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === "people") url.searchParams.set("tab", "people");
    else url.searchParams.delete("tab");
    window.history.replaceState(null, "", url);
  };

  return (
    <div className="flex min-h-full flex-col">
      <div className="border-b-2 border-black bg-white px-3 pt-3 sm:px-4">
        <label htmlFor="search" className="sr-only">
          Search
        </label>
        <input
          id="search"
          type="search"
          value={query}
          autoFocus
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
          placeholder={tab === "people" ? "Name or @username" : "Title, topic or author"}
          className="mac-input w-full"
        />
        <div role="tablist" aria-label="Search for" className="mt-3 flex gap-1">
          {(["posts", "people"] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => choose(key)}
              className="mac-tab -mb-[2px]"
            >
              {key === "posts" ? "Posts" : "People"}
            </button>
          ))}
        </div>
      </div>
      {tab === "posts" ? (
        <div className="mac-dither flex-1 bg-[#e9e9e9] p-3 sm:p-5">
          <section className="mac-card p-4">
            <PostResults query={query} />
          </section>
        </div>
      ) : (
        <PeopleView query={query} />
      )}
    </div>
  );
}
