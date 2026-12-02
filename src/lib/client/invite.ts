"use client";

import { getSupabase } from "./supabase";

export type InviteResult = { ok: true } | { ok: false; error: string } | { ok: false; fallback: true };

export function inviteMailto(email: string, origin: string, username: string | null): string {
  const link = username ? `${origin}/u/${encodeURIComponent(username)}` : origin;
  const subject = "Join me on Citetheory";
  const body = `I am using Citetheory to keep up with new research: short video explainers of real papers, and friends sharing what they read.\n\nJoin me here: ${link}`;
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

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
    const body = (await response.json().catch(() => ({}))) as { error?: string; fallback?: boolean };
    if (response.ok) return { ok: true };
    if (body.fallback) return { ok: false, fallback: true };
    return { ok: false, error: body.error ?? "Could not send the invite. Try again." };
  } catch {
    return { ok: false, error: "Could not send the invite. Try again." };
  }
}
