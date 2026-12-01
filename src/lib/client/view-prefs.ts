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

export const windowZoomStore = flag("rf-window-zoom-v1");
export const sidewaysStore = flag("rf-reels-sideways-v1");

export function useWindowZoom(): boolean {
  return useLocalStore(windowZoomStore);
}

export function useSideways(): boolean {
  return useLocalStore(sidewaysStore);
}
