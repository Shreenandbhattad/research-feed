"use client";

import Image from "next/image";
import Link from "next/link";
import { taste, useTaste } from "@/lib/client/taste";
import { authorPath } from "@/lib/authors/path";
import type { FeedItem } from "@/lib/feed/types";
import { formatCount } from "@/lib/format";
import type { AuthorPage } from "@/lib/openalex/author";
import { CollabGraph } from "./CollabGraph";

type Props = {
  query: string;
  page: AuthorPage | null;
};

function reelHref(item: FeedItem): string {
  const sandbox = item.id.startsWith("sandbox:");
  const params = new URLSearchParams({ start: item.id });
  if (sandbox) params.set("mode", "sandbox");
  return `/reels?${params.toString()}`;
}

function Stat({ label, value }: { label: string; value: number | null }) {
  if (value === null) return null;
  return (
    <div className="mac-card flex flex-col items-center px-3 py-1.5">
      <span className="font-pixel text-[18px] font-bold">{formatCount(value)}</span>
      <span className="text-[11px] text-mute">{label}</span>
    </div>
  );
}

function PaperRow({ item }: { item: FeedItem }) {
  const year = item.publishedAt?.slice(0, 4);
  return (
    <li className="border-b border-black/15 py-2 last:border-0">
      <a
        href={item.canonicalUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => taste.signal("open", item)}
        className="text-[14px] leading-snug font-semibold hover:underline"
      >
        {item.title}
      </a>
      <p className="text-[12px] text-mute">
        {[item.publisher, year, item.citations != null ? `${formatCount(item.citations)} citations` : null].filter(Boolean).join(" · ")}
      </p>
    </li>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-pixel text-[15px] font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function AuthorView({ query, page }: Props) {
  const profile = useTaste();

  if (!page) {
    return (
      <div className="mac-card m-4 flex flex-col gap-2 p-4">
        <p className="font-pixel text-[16px] font-bold">{query ? `No author found for "${query}"` : "No author chosen"}</p>
        <p className="text-[13px] text-mute">Tap the name of any author on a paper or reel to see their work here.</p>
      </div>
    );
  }

  const following = profile.follows.includes(page.name.toLowerCase());
  const toggleFollow = () => (following ? taste.unfollowAuthor(page.name) : taste.followAuthor(page.name));

  return (
    <div className="flex flex-col gap-5 p-4">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="font-pixel text-[22px] leading-tight font-bold">{page.name}</h1>
            {page.institution && <p className="text-[13px] text-mute">{page.institution}</p>}
          </div>
          <button
            type="button"
            onClick={toggleFollow}
            aria-pressed={following}
            className={`mac-btn ${following ? "" : "mac-btn-default"}`}
          >
            {following ? "Following" : "Follow"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Stat label="papers" value={page.works} />
          <Stat label="citations" value={page.citations} />
          <Stat label="h-index" value={page.hIndex} />
        </div>
        {page.topics.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Topics they work on">
            {page.topics.map((topic) => {
              const followed = profile.anchors.some((anchor) => anchor.id === `topic:${topic}`);
              return (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={followed}
                  onClick={() => (followed ? taste.unfollowTopic(topic) : taste.followTopic(topic))}
                  className={`mac-chip ${followed ? "bg-black text-white" : "hover:bg-black hover:text-white"}`}
                >
                  #{topic}
                </button>
              );
            })}
          </div>
        )}
        <p className="text-[12px] text-mute">
          Following an author puts their papers, and papers by the people they write with, higher in your feed.
        </p>
      </header>

      {page.videos.length > 0 && (
        <Section title="Video explainers">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {page.videos.map((item) => (
              <li key={item.id}>
                <Link href={reelHref(item)} className="mac-card block overflow-hidden hover:bg-mac-yellow">
                  {item.explainer?.poster && (
                    <Image
                      src={item.explainer.poster}
                      alt=""
                      width={180}
                      height={320}
                      className="aspect-[9/16] w-full border-b-2 border-black object-cover"
                    />
                  )}
                  <p className="line-clamp-2 p-2 text-[12px] font-semibold">{item.title}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {page.collaborators.length > 0 && (
        <Section title="Who they write with">
          <CollabGraph center={page.name} collaborators={page.collaborators} />
          <ul className="flex flex-wrap gap-1.5">
            {page.collaborators.map((person) => (
              <li key={person.name}>
                <Link
                  href={authorPath(person.name)}
                  className="block border border-black bg-white px-1.5 text-[12px] font-semibold shadow-[1px_1px_0_#000] hover:bg-mac-yellow"
                >
                  {person.name} <span className="font-normal text-mute">{person.papers}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {page.inFeed.length > 0 && (
        <Section title="In your feed now">
          <ul className="mac-card px-3">
            {page.inFeed.map((item) => (
              <PaperRow key={item.id} item={item} />
            ))}
          </ul>
        </Section>
      )}

      {page.recent.length > 0 && (
        <Section title="Latest papers">
          <ul className="mac-card px-3">
            {page.recent.map((item) => (
              <PaperRow key={item.id} item={item} />
            ))}
          </ul>
        </Section>
      )}

      {page.cited.length > 0 && (
        <Section title="Most cited">
          <ul className="mac-card px-3">
            {page.cited.map((item) => (
              <PaperRow key={item.id} item={item} />
            ))}
          </ul>
        </Section>
      )}

      {page.openAlexUrl && (
        <p className="text-[11px] text-mute">
          Papers and collaborators from{" "}
          <a href={page.openAlexUrl} target="_blank" rel="noopener noreferrer" className="underline">
            OpenAlex
          </a>
          , matched by name, so people who share a name can be mixed up.
        </p>
      )}
    </div>
  );
}
