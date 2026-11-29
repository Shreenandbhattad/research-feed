import { z } from "zod";
import { feedItemSchema } from "../feed/schema";
import type { FeedItem } from "../feed/types";

export type Library = {
  liked: Record<string, FeedItem>;
  saved: Record<string, FeedItem>;
  hidden: string[];
};

export const EMPTY_LIBRARY: Library = { liked: {}, saved: {}, hidden: [] };

const storedSchema = z.object({
  liked: z.record(z.string(), z.unknown()),
  saved: z.record(z.string(), z.unknown()),
  hidden: z.array(z.string()),
});

function toggle(map: Record<string, FeedItem>, item: FeedItem): Record<string, FeedItem> {
  if (map[item.id]) {
    const next = { ...map };
    delete next[item.id];
    return next;
  }
  return { [item.id]: item, ...map };
}

export function toggleLike(state: Library, item: FeedItem): Library {
  return { ...state, liked: toggle(state.liked, item) };
}

export function toggleSave(state: Library, item: FeedItem): Library {
  return { ...state, saved: toggle(state.saved, item) };
}

export function hideItem(state: Library, id: string): Library {
  return state.hidden.includes(id) ? state : { ...state, hidden: [...state.hidden, id] };
}

export function unhideAll(state: Library): Library {
  return { ...state, hidden: [] };
}

function validItems(entries: Record<string, unknown>): Record<string, FeedItem> {
  const items: Record<string, FeedItem> = {};
  for (const [id, value] of Object.entries(entries)) {
    const parsed = feedItemSchema.safeParse(value);
    if (parsed.success && parsed.data.id === id) items[id] = parsed.data;
  }
  return items;
}

export function parseLibrary(raw: string | null): Library {
  if (!raw) return EMPTY_LIBRARY;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return EMPTY_LIBRARY;
  }
  const parsed = storedSchema.safeParse(json);
  if (!parsed.success) return EMPTY_LIBRARY;
  return {
    liked: validItems(parsed.data.liked),
    saved: validItems(parsed.data.saved),
    hidden: parsed.data.hidden,
  };
}

export function mergeLibraries(local: Library, remote: Library): Library {
  return {
    liked: { ...remote.liked, ...local.liked },
    saved: { ...remote.saved, ...local.saved },
    hidden: [...new Set([...remote.hidden, ...local.hidden])],
  };
}

export function sameLibrary(a: Library, b: Library): boolean {
  return serializeLibrary(a) === serializeLibrary(b);
}

export function serializeLibrary(state: Library): string {
  return JSON.stringify(state);
}
