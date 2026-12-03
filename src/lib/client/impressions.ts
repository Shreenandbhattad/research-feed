"use client";

import { createLocalStore } from "./local-store";

type Seen = Record<string, [number, number]>;

const MAX_TRACKED = 600;
const MAX_SENT = 200;
const SAME_VISIT_MS = 30 * 60_000;
const FORGET_MS = 14 * 86_400_000;

function parse(raw: string | null): Seen {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw) as unknown;
    if (!value || typeof value !== "object") return {};
    const out: Seen = {};
    for (const [id, entry] of Object.entries(value as Record<string, unknown>)) {
      if (Array.isArray(entry) && typeof entry[0] === "number" && typeof entry[1] === "number") out[id] = [entry[0], entry[1]];
    }
    return out;
  } catch {
    return {};
  }
}

const store = createLocalStore<Seen>("rf-seen-v1", {}, parse, (value) => JSON.stringify(value));

export function recordImpression(id: string, now = Date.now()) {
  store.update((seen) => {
    const [count, last] = seen[id] ?? [0, 0];
    if (now - last < SAME_VISIT_MS) return seen;
    const next: Seen = { ...seen, [id]: [count + 1, now] };
    const ids = Object.keys(next);
    if (ids.length <= MAX_TRACKED) return next;
    ids.sort((a, b) => next[a]![1] - next[b]![1]);
    for (const old of ids.slice(0, ids.length - MAX_TRACKED)) delete next[old];
    return next;
  });
}

export function seenCounts(now = Date.now()): Record<string, number> {
  const entries = Object.entries(store.get())
    .filter(([, [count, last]]) => count >= 2 && now - last < FORGET_MS)
    .sort((a, b) => b[1][1] - a[1][1])
    .slice(0, MAX_SENT);
  return Object.fromEntries(entries.map(([id, [count]]) => [id, Math.min(100, count)]));
}

const DWELL_MS = 1000;
const timers = new Map<Element, ReturnType<typeof setTimeout>>();
const ids = new Map<Element, string>();
let observer: IntersectionObserver | null = null;

function watcher(): IntersectionObserver | null {
  if (typeof IntersectionObserver === "undefined") return null;
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const pending = timers.get(entry.target);
        if (entry.isIntersecting) {
          if (pending) continue;
          timers.set(
            entry.target,
            setTimeout(() => {
              timers.delete(entry.target);
              const id = ids.get(entry.target);
              if (id) recordImpression(id);
            }, DWELL_MS),
          );
        } else if (pending) {
          clearTimeout(pending);
          timers.delete(entry.target);
        }
      }
    },
    { threshold: 0.6 },
  );
  return observer;
}

export function watchImpression(element: Element, id: string): () => void {
  const current = watcher();
  if (!current) return () => {};
  ids.set(element, id);
  current.observe(element);
  return () => {
    current.unobserve(element);
    ids.delete(element);
    const pending = timers.get(element);
    if (pending) clearTimeout(pending);
    timers.delete(element);
  };
}
