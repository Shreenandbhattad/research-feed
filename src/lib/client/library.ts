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

const store = createLocalStore<Library>("rf-library-v1", EMPTY_LIBRARY, parseLibrary, serializeLibrary);

export const libraryActions = {
  toggleLike: (item: FeedItem) => store.update((state) => toggleLike(state, item)),
  toggleSave: (item: FeedItem) => store.update((state) => toggleSave(state, item)),
  hide: (id: string) => store.update((state) => hideItem(state, id)),
  unhideAll: () => store.update(unhideAll),
  clear: () => store.set(EMPTY_LIBRARY),
};

export function useLibrary(): Library & { hiddenSet: Set<string> } {
  const library = useLocalStore(store);
  const hiddenSet = useMemo(() => new Set(library.hidden), [library.hidden]);
  return { ...library, hiddenSet };
}
