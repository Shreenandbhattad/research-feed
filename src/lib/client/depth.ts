"use client";

import { useMemo } from "react";
import { effectiveLevel, initialDepth, parseDepth, type Depth } from "../depth";
import type { FeedItem } from "../feed/types";
import { storyFor, withLevel } from "../pilot";
import { useAuth } from "./auth";
import { createLocalStore, useLocalStore } from "./local-store";

const stores = new Map<string, ReturnType<typeof createLocalStore<Depth>>>();

export function depthStore(account: string | undefined) {
  const key = "cite-depth-v1:" + (account ?? "guest");
  let store = stores.get(key);
  if (!store) {
    store = createLocalStore<Depth>(key, initialDepth, parseDepth, JSON.stringify);
    stores.set(key, store);
  }
  return store;
}

export function useDepth() {
  const { account, status } = useAuth();
  const store = depthStore(account?.id);
  const value = useLocalStore(store);
  // The server and first hydration pass still have the guest default.
  return { store, value, level: effectiveLevel(value), ready: status !== "loading" };
}

export function usePilot(item: FeedItem) {
  const { level } = useDepth();
  return useMemo(() => {
    const pilot = storyFor(item);
    return pilot && withLevel(pilot, level);
  }, [item, level]);
}
