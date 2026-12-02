"use client";

import { getSupabase } from "./supabase";

export type InviteResult = { ok: true } | { ok: false; error: string };

export async function sendInvite(email: string): Promise<InviteResult> {
  const supabase = await getSupabase();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  if (!session) return { ok: false, error: "Sign in to invite friends." };
  try {
    const response = await fetch("/api/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ email }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (response.ok) return { ok: true };
    if (response.status === 501) return { ok: false, error: "Invites are not switched on yet." };
    return { ok: false, error: body.error ?? "Could not send the invite. Try again." };
  } catch {
    return { ok: false, error: "Could not send the invite. Try again." };
  }
}
