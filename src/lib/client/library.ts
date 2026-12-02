"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { FeedItem } from "../feed/types";
import {
  EMPTY_LIBRARY,
  hideItem,
  parseLibrary,
  serializeLibrary,
  toggleLike,
  toggleSave,
  unhideAll,
  type Library,
} from "../library/state";
import { createLocalStore, useLocalStore } from "./local-store";
import { taste } from "./taste";

export const libraryStore = createLocalStore<Library>("rf-library-v1", EMPTY_LIBRARY, parseLibrary, serializeLibrary);

export const libraryActions = {
  toggleLike: (item: FeedItem) => {
    const adding = !(item.id in libraryStore.get().liked);
    libraryStore.update((state) => toggleLike(state, item));
    if (adding) taste.signal("like", item);
  },
  toggleSave: (item: FeedItem) => {
    const adding = !(item.id in libraryStore.get().saved);
    libraryStore.update((state) => toggleSave(state, item));
    if (adding) taste.signal("save", item);
  },
  hide: (id: string) => libraryStore.update((state) => hideItem(state, id)),
  unhideAll: () => libraryStore.update(unhideAll),
  clear: () => libraryStore.set(EMPTY_LIBRARY),
};

export function useLibrary(): Library & { hiddenSet: Set<string> } {
  const library = useLocalStore(libraryStore);
  const hiddenSet = useMemo(() => new Set(library.hidden), [library.hidden]);
  return { ...library, hiddenSet };
}

export function useLibraryFlags(id: string): { liked: boolean; saved: boolean } {
  const liked = useSyncExternalStore(libraryStore.subscribe, () => id in libraryStore.get().liked, () => false);
  const saved = useSyncExternalStore(libraryStore.subscribe, () => id in libraryStore.get().saved, () => false);
  return { liked, saved };
}
