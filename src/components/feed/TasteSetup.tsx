"use client";

import { useEffect, useState } from "react";
import { searchSeeds, type SeedResult } from "@/lib/client/api";
import { createLocalStore, useLocalStore } from "@/lib/client/local-store";
import { taste } from "@/lib/client/taste";
import { topicLabel } from "@/lib/feed/topics";
import type { TopicCount } from "@/lib/feed/types";

const dismissed = createLocalStore<boolean>(
  "rf-taste-setup-dismissed",
  false,
  (raw) => raw === "1",
  (value) => (value ? "1" : "0"),
);

const MAX_SEEDS = 5;
const SEARCH_DELAY_MS = 450;

export function TasteSetup({ topics, onDone }: { topics: TopicCount[]; onDone: () => void }) {
  const hidden = useLocalStore(dismissed);
  const [picked, setPicked] = useState<string[]>([]);
  const [seeds, setSeeds] = useState<SeedResult[]>([]);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ query: string; results: SeedResult[] } | null>(null);

  const term = query.trim();
  useEffect(() => {
    if (term.length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchSeeds(term, controller.signal)
        .then((results) => setFound({ query: term, results }))
        .catch(() => undefined);
    }, SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  if (hidden) return null;

  const results = term.length >= 3 && found?.query === term ? found.results : null;
  const fields = topics.slice(0, 10).map((topic) => topic.name);
  const toggle = (name: string) =>
    setPicked((current) => (current.includes(name) ? current.filter((entry) => entry !== name) : [...current, name]));
  const ready = picked.length > 0 || seeds.length > 0;

  const apply = () => {
    for (const topic of picked) taste.followTopic(topic);
    for (const seed of seeds) {
      taste.signal("seed", { id: seed.id, title: seed.title, summary: seed.summary, topics: seed.topics, authors: seed.authors });
    }
    dismissed.set(true);
    onDone();
  };

  return (
    <details className="border-b border-neutral-200 bg-white" aria-label="Tune your feed">
      <summary className="cursor-pointer p-4 text-sm font-semibold text-blue-800">Choose your interests</summary>
      <div className="flex flex-col gap-4 p-4">
        <p className="text-[14px] leading-snug">
          Pick a few fields, or add papers you love. After that, the feed learns from what you save, open and watch.
        </p>

        <div>
          <p className="mb-2 text-[14px] font-bold">Fields</p>
          <div className="flex flex-wrap gap-1.5">
            {fields.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={picked.includes(name)}
                onClick={() => toggle(name)}
                className={`border-2 border-black px-2.5 py-0.5 text-[13px] font-semibold ${
                  picked.includes(name) ? "bg-mac-yellow shadow-[2px_2px_0_#000]" : "bg-white"
                }`}
              >
                {topicLabel(name)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="seed-search" className="mb-2 block text-[14px] font-bold">
            Papers you love <span className="font-sans text-[13px] font-normal text-mute">({seeds.length} of {MAX_SEEDS})</span>
          </label>
          {seeds.length > 0 && (
            <ul className="mb-2 flex flex-col gap-1.5">
              {seeds.map((seed) => (
                <li key={seed.id} className="flex items-center gap-2 border-2 border-black bg-mac-note px-2 py-1 text-[13px]">
                  <span className="min-w-0 flex-1 truncate font-semibold">{seed.title}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${seed.title}`}
                    onClick={() => setSeeds((current) => current.filter((entry) => entry.id !== seed.id))}
                    className="px-1 font-bold"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          {seeds.length < MAX_SEEDS && (
            <>
              <input
                id="seed-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Title, DOI or arXiv link"
                autoComplete="off"
                className="mac-input"
              />
              {term.length >= 3 && (
                <ul className="mt-2 flex flex-col divide-y-2 divide-dotted divide-black border-2 border-black bg-white">
                  {results === null && <li className="px-3 py-2 text-[13px] text-mute">Searching...</li>}
                  {results?.length === 0 && <li className="px-3 py-2 text-[13px] text-mute">No papers found. Try a DOI or arXiv link.</li>}
                  {results?.map((result) => (
                    <li key={result.id} className="flex items-start gap-2 px-3 py-2">
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 block text-[13px] leading-snug font-semibold">{result.title}</span>
                        <span className="block truncate text-[13px] text-mute">
                          {[result.venue, result.year, result.source === "catalog" ? "In your feed" : "OpenAlex"].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <button
                        type="button"
                        disabled={seeds.some((entry) => entry.id === result.id)}
                        onClick={() => {
                          setSeeds((current) => [...current, result].slice(0, MAX_SEEDS));
                          setQuery("");
                        }}
                        className="mac-btn flex-none !px-2.5 !py-0.5 !text-[13px]"
                      >
                        Add
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={!ready} onClick={apply} className="mac-btn mac-btn-default">
            Show my feed
          </button>
          <button type="button" onClick={() => dismissed.set(true)} className="mac-btn">
            Not now
          </button>
        </div>
      </div>
    </details>
  );
}
