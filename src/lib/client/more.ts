import { useCallback, useEffect, useRef, useState } from "react";
import type { FeedItem } from "../feed/types";
import { dedupeItems, interleave } from "../feed/merge";

type Source = "paper" | "video" | "article" | "newsletter" | "all";
export type Kind = Source | "mixed";
type Cursor = { kind: Source; cursor: string };
type Page = { items: FeedItem[]; next: string | null };

export function novelItems(existing: FeedItem[], items: FeedItem[]) {
  const key = (item: FeedItem) => item.title.trim().toLowerCase().replace(/\s+/g, " ");
  const titles = new Set(existing.map(key));
  const seen = new Set(existing.map((i) => i.id));
  return dedupeItems([...existing, ...items]).filter((item) => {
    if (seen.has(item.id) || titles.has(key(item))) return false;
    titles.add(key(item));
    return true;
  });
}

// Each source advances independently. A failed request keeps its place while the
// other source can still contribute stories, even after its first 300 ranked posts.
export async function nextSources(sources: Cursor[], query: string, recent: boolean, signal: AbortSignal) {
  const results = await Promise.allSettled(
    sources.map(async ({ kind, cursor }): Promise<Page> => {
      const params = new URLSearchParams({ kind, recent: recent ? "1" : "0" });
      if (query && kind !== "video") params.set("q", query.slice(0, 100));
      if (cursor) params.set("cursor", cursor);
      const res = await fetch("/api/more?" + params, { signal });
      if (!res.ok) throw new Error("Source unavailable");
      return res.json();
    }),
  );
  if (results.every((result) => result.status === "rejected")) throw new Error("Sources unavailable");
  const next: Cursor[] = [];
  const groups: FeedItem[][] = [];
  results.forEach((result, index) => {
    const source = sources[index]!;
    if (result.status === "rejected") {
      next.push(source);
      return;
    }
    const { items, next: cursor } = result.value;
    if (cursor && cursor !== source.cursor) next.push({ kind: source.kind, cursor });
    groups.push(source.kind === "video" && query ? items.filter((item) => item.topics.includes(query)) : items);
  });
  return { next, items: interleave(groups) };
}

export function useMore(kind: Kind, query: string, recent: boolean) {
  const [cursor, setCursor] = useState<Cursor[]>(() =>
    kind === "mixed"
      ? [
          { kind: "all", cursor: "" },
          { kind: "paper", cursor: "" },
        ]
      : [{ kind, cursor: "" }],
  );
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      pending.current?.abort();
      pending.current = null;
    },
    [],
  );
  const load = useCallback(
    async (existing: FeedItem[], append: (items: FeedItem[]) => void) => {
      if (!cursor.length || pending.current) return;
      const controller = new AbortController();
      pending.current = controller;
      setBusy(true);
      setError(false);
      try {
        let next = cursor;
        // A full upstream page can consist entirely of papers already in the ranking.
        // Bound automatic scanning so a sparse feed cannot spin forever.
        for (let i = 0; i < 4 && next.length; i++) {
          const page = await nextSources(next, query, recent, controller.signal);
          if (controller.signal.aborted) return;
          const fresh = novelItems(existing, page.items);
          next = page.next;
          if (fresh.length || !next.length) {
            setCursor(next);
            append(fresh);
            return;
          }
        }
        setCursor(next);
        setError(true);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (pending.current === controller) {
          pending.current = null;
          setBusy(false);
        }
      }
    },
    [cursor, query, recent],
  );
  return { load, busy, error, done: !cursor.length };
}
