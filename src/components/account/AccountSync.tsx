"use client";

import { useLibrarySync } from "@/lib/client/library-sync";

export function AccountSync() {
  useLibrarySync();
  return null;
}
