"use client";

import { useSyncExternalStore } from "react";

export type LocalStore<T> = {
  get: () => T;
  set: (next: T) => void;
  update: (change: (current: T) => T) => void;
  subscribe: (listener: () => void) => () => void;
  fallback: T;
};

export function createLocalStore<T>(
  key: string,
  fallback: T,
  parse: (raw: string | null) => T,
  serialize: (value: T) => string,
): LocalStore<T> {
  let value: T | undefined;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  const readStorage = (): T => {
    try {
      return parse(window.localStorage.getItem(key));
    } catch {
      return fallback;
    }
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key !== key) return;
    value = parse(event.newValue);
    notify();
  };

  const get = () => {
    value ??= readStorage();
    return value;
  };

  const persist = (next: T): boolean => {
    try {
      window.localStorage.setItem(key, serialize(next));
      return true;
    } catch {
      return false;
    }
  };

  const set = (next: T) => {
    value = next;
    persist(next);
    notify();
  };

  const subscribe = (listener: () => void) => {
    if (listeners.size === 0) window.addEventListener("storage", onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  };

  return { get, set, update: (change) => set(change(get())), subscribe, fallback };
}

export function useLocalStore<T>(store: LocalStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.fallback);
}
