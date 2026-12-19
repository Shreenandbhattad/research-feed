"use client";

import { useLayoutEffect, useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/lib/client/auth";
import { useDepth } from "@/lib/client/depth";
import { useLibrary } from "@/lib/client/library";
import { createLocalStore, useLocalStore } from "@/lib/client/local-store";
import { taste } from "@/lib/client/taste";
import type { FeedItem } from "@/lib/feed/types";
import { PeopleView } from "../social/PeopleView";
import { MoreSources } from "./MoreSources";
import { tokens } from "@/lib/reco/text";
import { PostCard } from "./PostCard";

export type Branch = { query: string; id?: string; position: number; recent?: boolean };
type Follow = { topic: string; checked: number };

const subscriptions = new Map<string, ReturnType<typeof createLocalStore<Follow[]>>>();
function forAccount(id: string) {
  const existing = subscriptions.get(id);
  if (existing) return existing;
  const store = createLocalStore<Follow[]>(
    "cite-searches-v1:" + id,
    [],
    (raw) => {
      try {
        const rows = JSON.parse(raw ?? "[]");
        return Array.isArray(rows)
          ? rows
              .filter(
                (r) => typeof r?.topic === "string" && r.topic.length <= 100 && Number.isFinite(r.checked),
              )
              .slice(0, 12)
          : [];
      } catch {
        return [];
      }
    },
    JSON.stringify,
  );
  subscriptions.set(id, store);
  return store;
}
export function useSubscriptions() {
  const { account } = useAuth();
  const store = useMemo(() => forAccount(account?.id ?? "guest"), [account?.id]);
  const follows = useLocalStore(store);
  return { follows, store };
}

export function useBranches(initial?: string) {
  const topRef = useRef<HTMLDivElement>(null);
  const [stack, setStack] = useState<Branch[]>(initial ? [{ query: initial, position: 0 }] : []);
  const position = useRef<number | null>(null);
  const searching = stack.length > 0;
  const open = useCallback((query: string, id?: string, recent = false) => {
    const text = query.trim();
    if (!id && text.length < 2) return;
    const y = topRef.current?.closest(".mac-body")?.scrollTop || 0;
    position.current = 0;
    setStack((s) => [
      ...(s.length >= 8 ? [s[0]!, ...s.slice(-6)] : s),
      { query: text.slice(0, id ? 300 : 100), id, position: y, recent },
    ]);
  }, []);
  const search = useCallback((term: string) => {
    const y = topRef.current?.closest(".mac-body")?.scrollTop ?? 0;
    setStack((s) => {
      if (term.length < 2) return s.length ? [] : s;
      if (s.length === 1 && !s[0]?.id && term === s[0]?.query) return s;
      return [{ query: term, position: s[0]?.position ?? y }];
    });
    position.current = 0;
  }, []);
  const back = () => {
    position.current = stack.at(-1)?.position ?? 0;
    setStack((s) => s.slice(0, -1));
  };
  useLayoutEffect(() => {
    const body = topRef.current?.closest(".mac-body");
    if (body && position.current !== null) body.scrollTop = position.current;
    position.current = null;
  }, [stack]);

  const results = (
    <>
      {stack.map((branch, i) => (
        <ResearchStream
          key={i + "-" + (branch.id ?? branch.query)}
          branch={branch}
          active={i === stack.length - 1}
          open={open}
          back={back}
          ancestors={stack.slice(0, i + 1).flatMap((b) => (b.id ? [b.id] : []))}
        />
      ))}
    </>
  );
  return { results, topRef, searching, open, search, current: stack[0]?.id ? "" : (stack[0]?.query ?? "") };
}

type Props = {
  branch: Branch;
  open: (q: string, id?: string, recent?: boolean) => void;
  back: () => void;
  active: boolean;
  ancestors: string[];
};

export function ResearchStream({ branch, open, back, active, ancestors }: Props) {
  const { level: currentLevel } = useDepth();
  // Page against one stable ranking while the story itself can change depth instantly.
  const [level] = useState(currentLevel);
  const { query, id } = branch;
  const { hiddenSet } = useLibrary();
  const { store, follows } = useSubscriptions();
  const follow = follows.find((f) => f.topic.toLowerCase() === query.toLowerCase());
  const [recent, setRecent] = useState(!!branch.recent);
  const [page, setPage] = useState<{ items: FeedItem[]; next: number | null; total?: number }>({
    items: [],
    next: 0,
  });
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const next = page.next;
  const load = useCallback(async () => {
    if (next === null || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({
        ...(id ? { from: id } : { q: query }),
        level,
        cursor: String(next),
        sort: recent ? "recent" : "relevant",
      });
      const res = await fetch("/api/discover?" + params, { signal: controller.signal });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as typeof page;
      if (controller.signal.aborted) return;
      setPage((prev) => {
        const ids = new Set(prev.items.map((p) => p.id));
        return { ...data, items: [...prev.items, ...data.items.filter((item) => !ids.has(item.id))] };
      });
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setLoading(false);
      }
    }
  }, [level, query, id, next, recent]);
  useEffect(
    () => () => {
      pending.current?.abort();
      pending.current = null;
    },
    [],
  );
  useEffect(() => {
    if (!active || error || next === null || !sentinel.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void load();
      },
      { rootMargin: "520px 0px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [load, active, error, next]);
  const toggle = () => {
    if (follow) {
      store.update((rows) => rows.filter((row) => row.topic !== follow.topic));
      taste.unfollowTopic(follow.topic);
    } else {
      store.update((rows) => [{ topic: query, checked: Date.now() }, ...rows].slice(0, 12));
      taste.followTopic(query);
    }
  };
  const visible = page.items.filter((item) => !hiddenSet.has(item.id) && !ancestors.includes(item.id));
  return (
    <section hidden={!active} aria-label={"Explore " + query}>
      <div className="stream-tools">
        <button type="button" onClick={back} className="mac-btn">
          ← Back
        </button>
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold" title={query}>
          {id ? "Related · " : ""}
          {query}
        </h2>
        {!id && !query.startsWith("@") && (
          <button type="button" className="mac-btn" aria-pressed={!!follow} onClick={toggle}>
            {follow ? "Following" : "＋ Follow"}
          </button>
        )}
      </div>
      {!id && active && <PeopleView key={query} query={query} />}
      <div className="story-stack mac-dither flex flex-col gap-5">
        {!query.startsWith("@") && (
          <div className="flex flex-wrap items-center gap-2 px-4 py-2 text-[13px]">
            <span>
              {query.startsWith("@") && !page.total
                ? ""
                : page.total === undefined
                  ? "Searching…"
                  : page.total
                    ? page.total + " in library"
                    : "Searching beyond the library"}
            </span>
            <button
              className="ml-auto underline"
              onClick={() => {
                pending.current?.abort();
                pending.current = null;
                setLoading(false);
                setError(false);
                setPage({ items: [], next: 0 });
                setRecent(!recent);
              }}
            >
              {recent ? "Sort by relevance" : "Newest first"}
            </button>
            {follow && (
              <button
                className="underline"
                onClick={() =>
                  store.update((rows) =>
                    rows.map((r) => (r.topic === follow.topic ? { ...r, checked: Date.now() } : r)),
                  )
                }
              >
                Mark caught up
              </button>
            )}
          </div>
        )}
        {visible.map((item) => (
          <div key={item.id}>
            {follow && Date.parse(item.publishedAt ?? "") > follow.checked && (
              <span className="mac-chip bg-mac-note">New since you caught up</span>
            )}
            <PostCard item={item} onTopic={(q) => open(q)} onExplore={(post) => open(post.title, post.id)} />
          </div>
        ))}
        <div ref={sentinel} />
        {loading && <div className="mac-progress" role="status" aria-label="Loading sources" />}
        {error && (
          <button className="mac-btn" onClick={() => void load()}>
            Couldn’t load sources · Retry
          </button>
        )}
        {next === null && !query.startsWith("@") && (
          <MoreSources
            key={String(recent)}
            active={active}
            existing={page.items}
            ancestors={ancestors}
            checked={follow?.checked}
            kind="paper"
            recent={recent}
            query={
              id
                ? query
                    .split(/\s+/)
                    .filter((word) => tokens(word).length)
                    .slice(0, 3)
                    .join(" ") || query
                : query
            }
            onTopic={(q) => open(q)}
            onExplore={(post) => open(post.topics[0] || post.title, post.id)}
          />
        )}
      </div>
    </section>
  );
}
