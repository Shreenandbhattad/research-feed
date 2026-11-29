"use client";

import { useMemo } from "react";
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

export const libraryStore = createLocalStore<Library>("rf-library-v1", EMPTY_LIBRARY, parseLibrary, serializeLibrary);

export const libraryActions = {
  toggleLike: (item: FeedItem) => libraryStore.update((state) => toggleLike(state, item)),
  toggleSave: (item: FeedItem) => libraryStore.update((state) => toggleSave(state, item)),
  hide: (id: string) => libraryStore.update((state) => hideItem(state, id)),
  unhideAll: () => libraryStore.update(unhideAll),
  clear: () => libraryStore.set(EMPTY_LIBRARY),
};

export function useLibrary(): Library & { hiddenSet: Set<string> } {
  const library = useLocalStore(libraryStore);
  const hiddenSet = useMemo(() => new Set(library.hidden), [library.hidden]);
  return { ...library, hiddenSet };
}
