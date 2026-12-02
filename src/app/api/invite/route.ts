import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const DAILY_LIMIT = 5;
const DAY_MS = 86_400_000;
const bodySchema = z.object({ email: z.email().max(254) });

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function POST(request: NextRequest) {
  const supabase = admin();
  if (!supabase) return NextResponse.json({ error: "Email invites are not set up", fallback: true }, { status: 501 });

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Sign in to invite friends" }, { status: 401 });
  const { data: who, error: authError } = await supabase.auth.getUser(token);
  if (authError || !who.user) return NextResponse.json({ error: "Sign in to invite friends" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That does not look like an email address" }, { status: 400 });
  const email = parsed.data.email.trim().toLowerCase();
  if (email === who.user.email?.toLowerCase()) return NextResponse.json({ error: "That is your own email" }, { status: 400 });

  const since = new Date(Date.now() - DAY_MS).toISOString();
  const { count } = await supabase
    .from("invites")
    .select("email_hash", { count: "exact", head: true })
    .eq("inviter_id", who.user.id)
    .gte("created_at", since);
  if ((count ?? 0) >= DAILY_LIMIT) {
    return NextResponse.json({ error: `You can send ${DAILY_LIMIT} invites a day. Try again tomorrow.` }, { status: 429 });
  }

  const emailHash = createHash("sha256").update(email).digest("hex");
  const { error: recordError } = await supabase.from("invites").insert({ inviter_id: who.user.id, email_hash: emailHash });
  if (recordError?.code === "23505") return NextResponse.json({ ok: true });
  if (recordError) {
    console.error(`[api/invite] ${recordError.message}`);
    return NextResponse.json({ error: "Could not send the invite. Try again." }, { status: 500 });
  }

  const origin = new URL(request.url).origin;
  const { error: inviteError } = await supabase.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${origin}/login`,
    data: { invited_by: who.user.id },
  });
  if (inviteError && !/already|registered|exists/i.test(inviteError.message)) {
    console.error(`[api/invite] ${inviteError.message}`);
    await supabase.from("invites").delete().eq("inviter_id", who.user.id).eq("email_hash", emailHash);
    return NextResponse.json({ error: "Could not send the invite. Try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
