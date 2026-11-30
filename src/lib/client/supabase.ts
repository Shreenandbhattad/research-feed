"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const authConfigured = Boolean(url && key);

let client: Promise<SupabaseClient | null> | undefined;

export function getSupabase(): Promise<SupabaseClient | null> {
  client ??=
    url && key
      ? import("@supabase/supabase-js").then(({ createClient }) =>
          createClient(url, key, {
            auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
          }),
        )
      : Promise.resolve(null);
  return client;
}
