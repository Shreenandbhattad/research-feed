"use client";

import { useMemo } from "react";
import { effectiveLevel, initialDepth, parseDepth, type Depth } from "../depth";
import { pilotFor, withLevel } from "../pilot";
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
  const { account } = useAuth();
  const store = depthStore(account?.id);
  const value = useLocalStore(store);
  return { store, value, level: effectiveLevel(value) };
}

export function usePilot(id: string) {
  const { level } = useDepth();
  const pilot = pilotFor(id);
  return useMemo(() => pilot && withLevel(pilot, level), [pilot, level]);
}
