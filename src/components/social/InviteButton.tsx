"use client";

import { useState } from "react";
import { inviteMailto, sendInvite } from "@/lib/client/invite";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InviteButton({ username }: { username: string | null }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; good: boolean } | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const address = email.trim();
    if (!EMAIL.test(address)) {
      setMessage({ text: "That does not look like an email address.", good: false });
      return;
    }
    setBusy(true);
    setMessage(null);
    const result = await sendInvite(address);
    setBusy(false);
    if (result.ok) {
      setEmail("");
      setMessage({ text: `Invite sent to ${address}.`, good: true });
    } else if ("fallback" in result) {
      window.location.href = inviteMailto(address, window.location.origin, username);
      setMessage({ text: "Your email app has the invite ready to send.", good: true });
    } else {
      setMessage({ text: result.error, good: false });
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="mac-btn">
        Invite a friend
      </button>
      {open && (
        <form onSubmit={submit} className="flex w-full flex-col gap-2" noValidate>
          <div className="flex flex-wrap gap-2">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Their email"
              aria-label="Friend's email"
              autoComplete="off"
              autoFocus
              className="mac-input min-w-0 flex-1"
            />
            <button type="submit" disabled={busy} className="mac-btn mac-btn-default">
              {busy ? "Sending..." : "Send"}
            </button>
          </div>
          <p aria-live="polite" className={`min-h-[18px] text-[13px] font-semibold ${message?.good ? "text-mac-green" : "text-mac-red"}`}>
            {message?.text}
          </p>
          <p className="text-[13px] text-mute">Opens an invite with a link to join, ready to send.</p>
        </form>
      )}
    </>
  );
}
