"use client";

import { useState } from "react";
import { inviteMailto, sendInvite } from "@/lib/client/invite";
import { Panel } from "../settings/Panel";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InvitePanel({ username }: { username: string | null }) {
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
    <Panel title="Invite a friend">
      <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
        <label htmlFor="invite-email" className="font-pixel text-[14px] font-bold">
          Their email
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id="invite-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="friend@example.com"
            autoComplete="off"
            className="mac-input min-w-0 flex-1"
          />
          <button type="submit" disabled={busy} className="mac-btn mac-btn-default">
            {busy ? "Sending..." : "Send invite"}
          </button>
        </div>
        <p aria-live="polite" className={`min-h-[18px] text-[13px] font-semibold ${message?.good ? "text-mac-green" : "text-mac-red"}`}>
          {message?.text}
        </p>
        <p className="text-[12px] text-mute">
          We send one email with a link to join. We never keep their address, only a scrambled copy so you cannot send twice.
        </p>
      </form>
    </Panel>
  );
}
