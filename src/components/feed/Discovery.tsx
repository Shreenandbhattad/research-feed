"use client";

import Link from "next/link";
import type { FeedItem } from "@/lib/feed/types";
import { authorPath } from "@/lib/authors/path";

export const fields = [
  "Space",
  "Climate",
  "Economics",
  "History",
  "Engineering",
  "Psychology",
  "Art",
  "Health",
  "AI",
  "Literature",
  "Philosophy",
  "Society",
  "Physics",
  "Education",
  "Biology",
  "Mathematics",
];

export function Discovery({ posts, search }: { posts: FeedItem[]; search: (q: string) => void }) {
  const names = [...new Set(posts.flatMap((item) => item.authors.slice(0, 1).map((a) => a.name.split(" | ")[0]!)))]
    .filter((n) => n && n.length < 50)
    .slice(0, 3);
  return (
    <aside className="discovery">
      <section className="mac-card">
        <div className="mac-tbar !mx-0">
          <h2 className="mac-title">Explore fields</h2>
        </div>
        <div className="grid grid-cols-2 gap-x-2 px-3 py-2">
          {fields.map((name, i) => (
            <button key={name} className="field-link" onClick={() => search(name)}>
              <i style={{ background: ["#5391c7", "#4a9872", "#ba7044", "#886ab6"][i % 4] }} />
              {name}
            </button>
          ))}
        </div>
      </section>
      <section className="mac-card">
        <div className="mac-tbar !mx-0">
          <h2 className="mac-title">People in this feed</h2>
        </div>
        <div className="grid gap-2 p-3 text-sm">
          {names.map((name) => (
            <Link key={name} href={authorPath(name)} prefetch={false} className="truncate hover:underline">
              {name} →
            </Link>
          ))}
          <Link href="/search?tab=people" className="font-semibold text-[#23549b] hover:underline">
            Find people on CITE →
          </Link>
        </div>
      </section>
    </aside>
  );
}
