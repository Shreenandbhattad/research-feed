import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ email: z.email().max(254) });

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

function invitation(name: string, link: string) {
  const subject = `${name} invited you to CITE`;
  const text = `${name} invited you to CITE.\n\nShort video explainers of real research papers, and friends sharing what they read.\n\nJoin here: ${link}\n\nIf you did not expect this, you can ignore this email.`;
  const html = `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111">
<p style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#0b1437;font-weight:700;margin:0 0 16px">CITE</p>
<h1 style="font-size:22px;margin:0 0 12px">${escape(name)} invited you to CITE</h1>
<p style="font-size:15px;line-height:1.5;margin:0 0 20px">Short video explainers of real research papers, and friends sharing what they read.</p>
<p style="margin:0 0 24px"><a href="${escape(link)}" style="display:inline-block;background:#0b1437;color:#fff;text-decoration:none;padding:12px 18px;border-radius:6px;font-weight:600">Join ${escape(name)} on CITE</a></p>
<p style="font-size:12px;color:#777;margin:0">If you did not expect this, you can ignore this email.</p>
</div>`;
  return { subject, text, html };
}

export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  const sender = process.env.INVITE_FROM;
  const from = sender && "CITE <" + (sender.match(/<([^<>]+)>/)?.[1] ?? sender.trim()) + ">";
  if (!url || !anonKey || !resendKey || !from) {
    return NextResponse.json({ error: "Invites are not switched on yet" }, { status: 501 });
  }

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Sign in to invite friends" }, { status: 401 });
  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: who, error: authError } = await supabase.auth.getUser(token);
  if (authError || !who.user) return NextResponse.json({ error: "Sign in to invite friends" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That does not look like an email address" }, { status: 400 });
  const email = parsed.data.email.trim().toLowerCase();
  if (email === who.user.email?.toLowerCase()) return NextResponse.json({ error: "That is your own email" }, { status: 400 });

  const emailHash = createHash("sha256").update(email).digest("hex");
  const { error: recordError } = await supabase.from("invites").insert({ inviter_id: who.user.id, email_hash: emailHash });
  if (recordError?.code === "23505") return NextResponse.json({ ok: true });
  if (recordError) {
    const limited = /5 invites a day/.test(recordError.message);
    if (!limited) console.error(`[api/invite] ${recordError.message}`);
    return NextResponse.json(
      { error: limited ? "You can send 5 invites a day. Try again tomorrow." : "Could not send the invite. Try again." },
      { status: limited ? 429 : 500 },
    );
  }

  const { data: profile } = await supabase.from("profiles").select("username, display_name").eq("id", who.user.id).maybeSingle();
  const name = (profile?.display_name as string | null) || (profile?.username ? `@${profile.username}` : "A friend");
  const origin = new URL(request.url).origin;
  const link = profile?.username ? `${origin}/u/${encodeURIComponent(String(profile.username))}` : origin;
  const message = invitation(name.slice(0, 60), link);

  const sent = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [email], subject: message.subject, html: message.html, text: message.text }),
  }).catch(() => null);
  if (!sent?.ok) {
    console.error(`[api/invite] email provider returned ${sent?.status ?? "no response"}`);
    await supabase.from("invites").delete().eq("inviter_id", who.user.id).eq("email_hash", emailHash);
    return NextResponse.json({ error: "Could not send the invite. Try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
