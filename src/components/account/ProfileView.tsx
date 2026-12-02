"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cleanDisplayName } from "@/lib/account/validate";
import { loadProfile, saveDisplayName, signOut, useAuth, type Profile } from "@/lib/client/auth";
import { useLibrary } from "@/lib/client/library";
import { getCounts, listFriends, setUsername, usernameAvailable, useUnreadShares, type Counts } from "@/lib/client/social";
import { normalizeUsername, profilePath, suggestUsername, usernameProblem } from "@/lib/social/username";
import { useToast } from "../desktop/Toast";
import { Panel } from "../settings/Panel";
import { FriendsPicksPanel, ShareLikesToggle } from "../social/FriendTaste";
import { InviteButton } from "../social/InviteButton";
import { useMyCommentCount } from "../discuss/useMyCommentCount";
import { Avatar } from "../social/Avatar";
import { Loading } from "../Skeleton";

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">{children}</div>;
}

function Stat({ label, value, href }: { label: string; value: number | string; href?: string }) {
  const inner = (
    <>
      <span className="mt-1 text-[12px] text-mute">{label}</span>
      <span className="font-pixel text-[22px] leading-none font-bold">{value}</span>
    </>
  );
  const className = "flex flex-col-reverse border-2 border-black bg-white py-2 text-center shadow-[2px_2px_0_#000]";
  return href ? (
    <Link href={href} className={`${className} hover:bg-[#f0f0f0]`}>
      {inner}
    </Link>
  ) : (
    <div className={className}>{inner}</div>
  );
}

export function ProfileView() {
  const { status, account } = useAuth();
  const { liked, saved } = useLibrary();
  const unread = useUnreadShares();
  const commentCount = useMyCommentCount();
  const notify = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [friendCount, setFriendCount] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availability, setAvailability] = useState<{ name: string; free: boolean | null } | null>(null);

  const userId = account?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    Promise.all([loadProfile(userId), getCounts(userId), listFriends(userId)]).then(([loaded, nextCounts, friends]) => {
      if (cancelled) return;
      setProfile(loaded);
      setCounts(nextCounts);
      setFriendCount(friends.length);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const candidate = normalizeUsername(handle);
  const currentHandle = profile?.username ?? null;
  const needsCheck = editing && Boolean(userId) && candidate !== currentHandle && usernameProblem(candidate) === null;

  useEffect(() => {
    if (!needsCheck || !userId) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      usernameAvailable(candidate, userId).then((free) => {
        if (!cancelled) setAvailability({ name: candidate, free });
      });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [needsCheck, candidate, userId]);

  const formatProblem = editing && candidate !== currentHandle ? usernameProblem(candidate) : null;
  const checked = availability?.name === candidate ? availability.free : undefined;
  const handleStatus: { text: string; tone: string } | null = !editing || candidate === currentHandle
    ? null
    : formatProblem
      ? { text: formatProblem, tone: "text-mute" }
      : checked === undefined
        ? { text: "Checking...", tone: "text-mute" }
        : checked === null
          ? null
          : checked
            ? { text: `@${candidate} is available`, tone: "text-mac-green" }
            : { text: `@${candidate} is taken`, tone: "text-mac-red" };

  if (status === "loading") {
    return (
      <Shell>
        <Panel title="Profile">
          <Loading />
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
            <p className="text-[14px]">Sign in to keep your library on every device, follow friends and send them posts.</p>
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
  const username = profile?.username ?? null;
  const loaded = profile !== null;

  const startEdit = () => {
    setName(displayName ?? "");
    setHandle(username ?? suggestUsername(displayName, account.email));
    setError(null);
    setEditing(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanName = cleanDisplayName(name);
    const cleanHandle = normalizeUsername(handle);
    const handleProblem = usernameProblem(cleanHandle);
    if (!cleanName) {
      setError("Enter a name.");
      return;
    }
    if (handleProblem) {
      setError(handleProblem);
      return;
    }
    setBusy(true);
    setError(null);
    if (cleanHandle !== username) {
      const problem = await setUsername(account.id, cleanHandle);
      if (problem) {
        setBusy(false);
        setError(problem);
        return;
      }
    }
    if (cleanName !== displayName) {
      const problem = await saveDisplayName(account.id, cleanName);
      if (problem) {
        setBusy(false);
        setError(problem);
        return;
      }
    }
    setBusy(false);
    setProfile((current) => ({ avatarUrl: current?.avatarUrl ?? null, displayName: cleanName, username: cleanHandle }));
    setEditing(false);
    notify("Profile saved");
  };

  const copyLink = async () => {
    if (!username) return;
    const url = `${window.location.origin}${profilePath(username)}`;
    try {
      await navigator.clipboard.writeText(url);
      notify("Profile link copied");
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  return (
    <Shell>
      <Panel title="Profile">
        <div className="flex items-center gap-4">
          <Avatar id={account.id} name={displayName ?? account.email} avatarUrl={avatar} size={64} />
          <div className="min-w-0">
            <p className="truncate font-pixel text-[20px] font-bold">{displayName ?? "No name yet"}</p>
            <p className="truncate text-[13px] text-mute">{username ? `@${username}` : account.email}</p>
            <span className="mac-chip mt-1">{account.provider === "google" ? "Google" : "Email code"}</span>
          </div>
        </div>

        {loaded && !username && !editing && (
          <div className="mt-4 border-2 border-black bg-mac-note p-3">
            <p className="text-[14px] font-semibold">Choose a username so friends can find you.</p>
            <button type="button" onClick={startEdit} className="mac-btn mac-btn-default mt-2">
              Choose a username
            </button>
          </div>
        )}

        {editing ? (
          <form onSubmit={save} className="mt-4 flex flex-col gap-2" noValidate>
            <label htmlFor="name" className="font-pixel text-[14px] font-bold">
              Display name
            </label>
            <input id="name" value={name} maxLength={60} onChange={(event) => setName(event.target.value)} className="mac-input" />
            <label htmlFor="username" className="mt-2 font-pixel text-[14px] font-bold">
              Username
            </label>
            <div className="flex items-center gap-2">
              <span className="font-pixel text-[16px] font-bold">@</span>
              <input
                id="username"
                value={handle}
                maxLength={21}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(event) => setHandle(normalizeUsername(event.target.value))}
                className="mac-input"
              />
            </div>
            <p aria-live="polite" className={`min-h-[18px] text-[13px] font-semibold ${handleStatus?.tone ?? "text-mute"}`}>
              {handleStatus?.text ?? "3 to 20 characters: letters, numbers, dots and underscores."}
            </p>
            <p role="alert" aria-live="polite" className="min-h-[18px] text-[13px] font-semibold text-mac-red">
              {error}
            </p>
            <div className="flex gap-3">
              <button type="submit" disabled={busy || checked === false} className="mac-btn mac-btn-default">
                {busy ? "Saving..." : "Save"}
              </button>
              <button type="button" onClick={() => setEditing(false)} className="mac-btn">
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={startEdit} className="mac-btn">
              Edit profile
            </button>
            {username && (
              <>
                <Link href={profilePath(username)} className="mac-btn">
                  View public page
                </Link>
                <button type="button" onClick={copyLink} className="mac-btn">
                  Copy link
                </button>
              </>
            )}
          </div>
        )}
      </Panel>

      <Panel title="Friends">
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Followers" value={counts?.followers ?? "-"} href={username ? `${profilePath(username)}?tab=followers` : undefined} />
          <Stat label="Following" value={counts?.following ?? "-"} href={username ? `${profilePath(username)}?tab=following` : undefined} />
          <Stat label="Friends" value={friendCount ?? "-"} />
        </div>
        <p className="mt-3 text-[13px] text-mute">Friends follow each other, and can send each other posts.</p>
        <ShareLikesToggle userId={account.id} />
        <div className="mt-3 flex flex-wrap gap-3">
          <Link href="/people" className="mac-btn mac-btn-default">
            Find people
          </Link>
          <InviteButton username={username} />
          <Link href="/inbox" className="mac-btn">
            Shared with you
            {unread > 0 && <span className="ml-1 bg-mac-red px-1.5 text-white">{unread}</span>}
          </Link>
        </div>
      </Panel>

      <FriendsPicksPanel />

      <Panel title="Your library">
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Saved" value={Object.keys(saved).length} href="/saved" />
          <Stat label="Liked" value={Object.keys(liked).length} href="/saved" />
          <Stat label="Comments" value={commentCount ?? "-"} href="/comments" />
        </div>
        <p className="mt-4 text-[13px] text-mute">Synced to your account. Sign in on another device to see the same library.</p>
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
