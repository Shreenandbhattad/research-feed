import { useCallback, useEffect, useRef, useState } from "react";
import type { FeedItem } from "../feed/types";
import { dedupeItems } from "../feed/merge";

export type Kind = "paper" | "video" | "article" | "newsletter" | "all";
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

export function useMore(kind: Kind, query: string, recent: boolean) {
  const [cursor, setCursor] = useState<string | null>("");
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
      if (cursor === null || pending.current) return;
      const controller = new AbortController();
      pending.current = controller;
      setBusy(true);
      setError(false);
      try {
        let next: string | null = cursor;
        // A full upstream page can consist entirely of papers already in the ranking.
        // Bound automatic scanning so a sparse feed cannot spin forever.
        for (let i = 0; i < 4 && next !== null; i++) {
          const params = new URLSearchParams({ kind, recent: recent ? "1" : "0" });
          if (query && kind !== "video") params.set("q", query.slice(0, 100));
          if (next) params.set("cursor", next);
          const res = await fetch("/api/more?" + params, { signal: controller.signal });
          if (!res.ok) throw new Error();
          const page: Page = await res.json();
          if (controller.signal.aborted) return;
          const rows =
            kind === "video" && query ? page.items.filter((p) => p.topics.includes(query)) : page.items;
          const fresh = novelItems(existing, rows);
          next = page.next === next ? null : page.next;
          if (fresh.length || next === null) {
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
    [cursor, query, kind, recent],
  );
  return { load, busy, error, done: cursor === null };
}
