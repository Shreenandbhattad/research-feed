"use client";

import { createLocalStore, useLocalStore } from "./local-store";

function flag(key: string) {
  return createLocalStore<boolean>(
    key,
    false,
    (raw) => raw === "1",
    (value) => (value ? "1" : "0"),
  );
}

export const sidewaysStore = flag("rf-reels-sideways-v1");

export function useSideways(): boolean {
  return useLocalStore(sidewaysStore);
}
