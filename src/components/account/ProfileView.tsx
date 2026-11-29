"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cleanDisplayName, initialsOf } from "@/lib/account/validate";
import { loadProfile, saveDisplayName, signOut, useAuth, type Profile } from "@/lib/client/auth";
import { useLibrary } from "@/lib/client/library";
import { useToast } from "../desktop/Toast";
import { Panel } from "../settings/Panel";

function isGoogleAvatar(url: string | null): url is string {
  if (!url) return false;
  try {
    return new URL(url).hostname.endsWith(".googleusercontent.com");
  } catch {
    return false;
  }
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">{children}</div>;
}

export function ProfileView() {
  const { status, account } = useAuth();
  const { liked, saved, hidden } = useLibrary();
  const notify = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const userId = account?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    loadProfile(userId).then((loaded) => {
      if (!cancelled) setProfile(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (status === "loading") {
    return (
      <Shell>
        <Panel title="Profile">
          <p className="font-pixel text-[15px]">Loading...</p>
        </Panel>
      </Shell>
    );
  }

  if (status === "disabled") {
    return (
      <Shell>
        <Panel title="Profile">
          <p className="text-[14px]">Accounts are not switched on for this site yet.</p>
          <p className="mt-2 text-[13px] text-mute">Your likes and saves stay in this browser.</p>
        </Panel>
      </Shell>
    );
  }

  if (status === "signed-out" || !account) {
    return (
      <Shell>
        <Panel title="Profile">
          <div className="flex flex-col items-start gap-3">
            <span className="grid size-16 place-items-center border-2 border-black bg-mac-green font-pixel text-[26px] font-bold shadow-[3px_3px_0_#000]">
              ?
            </span>
            <p className="font-pixel text-[18px] font-bold">You are not signed in</p>
            <p className="text-[14px]">Sign in with Google or an email code to keep your likes and saves on every device.</p>
            <Link href="/login?next=/profile" className="mac-btn mac-btn-default">
              Sign in
            </Link>
          </div>
        </Panel>
      </Shell>
    );
  }

  const displayName = profile?.displayName ?? account.name;
  const avatar = profile?.avatarUrl ?? account.avatarUrl;
  const counts: [string, number][] = [
    ["Saved", Object.keys(saved).length],
    ["Liked", Object.keys(liked).length],
    ["Hidden", hidden.length],
  ];

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = cleanDisplayName(name);
    if (!cleaned) return;
    setBusy(true);
    const problem = await saveDisplayName(account.id, cleaned);
    setBusy(false);
    if (problem) {
      notify(problem);
      return;
    }
    setProfile((current) => ({ avatarUrl: current?.avatarUrl ?? null, displayName: cleaned }));
    setEditing(false);
    notify("Name saved");
  };

  return (
    <Shell>
      <Panel title="Profile">
        <div className="flex items-center gap-4">
          {isGoogleAvatar(avatar) ? (
            <Image
              src={avatar}
              alt=""
              width={64}
              height={64}
              className="size-16 border-2 border-black object-cover shadow-[3px_3px_0_#000]"
            />
          ) : (
            <span className="grid size-16 flex-none place-items-center border-2 border-black bg-mac-yellow font-pixel text-[24px] font-bold shadow-[3px_3px_0_#000]">
              {initialsOf(displayName, account.email)}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-pixel text-[20px] font-bold">{displayName ?? "No name yet"}</p>
            <p className="truncate text-[13px] text-mute">{account.email}</p>
            <span className="mac-chip mt-1">{account.provider === "google" ? "Google" : "Email code"}</span>
          </div>
        </div>
        {editing ? (
          <form onSubmit={save} className="mt-4 flex flex-col gap-2">
            <label htmlFor="name" className="font-pixel text-[14px] font-bold">
              Display name
            </label>
            <input
              id="name"
              value={name}
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
              className="mac-input"
              autoFocus
            />
            <div className="flex gap-3">
              <button type="submit" disabled={busy || !cleanDisplayName(name)} className="mac-btn mac-btn-default">
                {busy ? "Saving..." : "Save"}
              </button>
              <button type="button" onClick={() => setEditing(false)} className="mac-btn">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setName(displayName ?? "");
              setEditing(true);
            }}
            className="mac-btn mt-4"
          >
            Edit name
          </button>
        )}
      </Panel>

      <Panel title="Your library">
        <dl className="grid grid-cols-3 gap-3 text-center">
          {counts.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse border-2 border-black bg-white py-2 shadow-[2px_2px_0_#000]">
              <dt className="mt-1 text-[12px] text-mute">{label}</dt>
              <dd className="font-pixel text-[22px] leading-none font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-[13px] text-mute">Synced to your account. Sign in on another device to see the same library.</p>
        <Link href="/saved" className="mac-btn mt-3">
          Open saved
        </Link>
      </Panel>

      <Panel title="Account">
        <p className="text-[13px] text-mute">Signing out removes your library from this browser. It stays in your account.</p>
        <button
          type="button"
          onClick={async () => {
            await signOut();
            notify("Signed out");
          }}
          className="mac-btn mt-3"
        >
          Sign out
        </button>
      </Panel>
    </Shell>
  );
}
