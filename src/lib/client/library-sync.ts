"use client";

import { useEffect, useState } from "react";
import { mergeLibraries, parseLibrary, sameLibrary, serializeLibrary, type Library } from "../library/state";
import { OWNER_KEY, useAuth } from "./auth";
import { libraryStore } from "./library";
import { authConfigured, getSupabase } from "./supabase";

const PUSH_DELAY_MS = 800;

function readOwner(): string | null {
  try {
    return window.localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function writeOwner(userId: string) {
  try {
    window.localStorage.setItem(OWNER_KEY, userId);
  } catch {}
}

export function useLibrarySync() {
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const { status, account } = useAuth();
  const userId = status === "signed-in" ? (account?.id ?? null) : null;

  useEffect(() => {
    if (!authConfigured || !userId) return;
    let cancelled = false;
    let applying = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let lastPushed = "";

    const push = async (library: Library) => {
      const supabase = await getSupabase();
      if (!supabase) return;
      const json = serializeLibrary(library);
      if (json === lastPushed) return;
      lastPushed = json;
      const { error } = await supabase
        .from("libraries")
        .upsert({ user_id: userId, data: JSON.parse(json), updated_at: new Date().toISOString() });
      if (error) {
        lastPushed = "";
        console.warn(`[library] sync failed: ${error.message}`);
      }
    };

    const pull = async (firstOnDevice: boolean) => {
      const supabase = await getSupabase();
      if (!supabase) return;
      const { data, error } = await supabase.from("libraries").select("data").eq("user_id", userId).maybeSingle();
      if (cancelled || error) return;
      const remote = data ? parseLibrary(JSON.stringify(data.data)) : null;
      const local = libraryStore.get();
      const next = firstOnDevice ? (remote ? mergeLibraries(local, remote) : local) : (remote ?? local);
      writeOwner(userId);
      if (remote) lastPushed = serializeLibrary(remote);
      if (!sameLibrary(next, local)) {
        applying = true;
        libraryStore.set(next);
        applying = false;
      }
      // The local library can be empty while a different device holds the latest likes.
      setLoadedFor(userId);
      await push(next);
    };

    void pull(readOwner() !== userId);

    const unsubscribe = libraryStore.subscribe(() => {
      if (applying) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        void push(libraryStore.get());
      }, PUSH_DELAY_MS);
    });

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (timer) {
        clearTimeout(timer);
        timer = null;
        void push(libraryStore.get());
        return;
      }
      void pull(false);
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      setLoadedFor(null);
      if (timer) clearTimeout(timer);
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId]);
  return loadedFor === userId && !!userId;
}
