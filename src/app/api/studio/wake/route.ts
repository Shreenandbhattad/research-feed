import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { dispatchRequest } from "@/lib/studio/wake";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const dispatch = dispatchRequest(process.env.GITHUB_DISPATCH_REPO ?? "", process.env.GITHUB_DISPATCH_TOKEN ?? "");
  if (!url || !anonKey || !dispatch) return NextResponse.json({ ok: false, reason: "off" }, { status: 202 });

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: who, error: authError } = await supabase.auth.getUser(token);
  if (authError || !who.user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { data: queued } = await supabase
    .from("video_jobs")
    .select("id")
    .eq("user_id", who.user.id)
    .eq("status", "queued")
    .limit(1);
  if (!queued?.length) return NextResponse.json({ ok: true, woke: false });

  const response = await fetch(dispatch.url, { ...dispatch.init, signal: AbortSignal.timeout(10_000) }).catch(() => null);
  if (!response?.ok) {
    console.error(`[api/studio/wake] dispatch failed ${response?.status ?? "network"}`);
    return NextResponse.json({ ok: false, reason: "dispatch" }, { status: 202 });
  }
  return NextResponse.json({ ok: true, woke: true });
}
