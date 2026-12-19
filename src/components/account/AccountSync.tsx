"use client";

import { useLikeSync } from "@/lib/client/friend-likes";
import { useLibrarySync } from "@/lib/client/library-sync";

export function AccountSync() {
  const libraryReady = useLibrarySync();
  useLikeSync(libraryReady);
  return null;
}
