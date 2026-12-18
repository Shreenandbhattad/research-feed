"use client";
import { useState, useEffect } from "react";
import { PeopleView } from "../social/PeopleView";
import { useBranches } from "../feed/ResearchStream";
import { fields } from "../feed/Discovery";

export type SearchTab = "posts" | "people";

function PostResults({ initial }: { initial: string }) {
  const { results, topRef, searching, open } = useBranches(initial.length >= 2 ? initial : undefined);
  return (
    <div ref={topRef}>
      {results}
      {!searching && (
        <div className="p-4">
          <h2 className="mb-3 font-bold">Explore a field</h2>
          <div className="flex flex-wrap gap-2">
            {fields.map((f) => (
              <button className="mac-btn" key={f} onClick={() => open(f)}>
                {f}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SearchView({ initialTab, initialQuery }: { initialTab: SearchTab; initialQuery: string }) {
  const [tab, setTab] = useState<SearchTab>(initialTab);
  const [query, setQuery] = useState(initialQuery.slice(0, 100));
  const [submitted, submit] = useState(query.trim());
  useEffect(() => {
    const timer = setTimeout(() => submit(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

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
          maxLength={100}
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
      {tab === "posts" ? <PostResults key={submitted} initial={submitted} /> : <PeopleView query={query} />}
    </div>
  );
}
