import { useSyncExternalStore } from "react";

export const SPEEDS = [1, 1.5, 2] as const;
export type Speed = (typeof SPEEDS)[number];

const KEY = "research-feed:speed";

export function parseSpeed(raw: string | null): Speed {
  const value = Number(raw);
  return (SPEEDS as readonly number[]).includes(value) ? (value as Speed) : 1;
}

let current: Speed = 1;
let loaded = false;
const listeners = new Set<() => void>();

function getSpeed(): Speed {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    try {
      current = parseSpeed(window.localStorage.getItem(KEY));
    } catch {
      current = 1;
    }
  }
  return current;
}

export function setSpeed(next: Speed) {
  current = next;
  loaded = true;
  try {
    window.localStorage.setItem(KEY, String(next));
  } catch {}
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSpeed(): Speed {
  return useSyncExternalStore(subscribe, getSpeed, () => 1);
}

export function speedLabel(speed: Speed): string {
  return `${speed}x`;
}
