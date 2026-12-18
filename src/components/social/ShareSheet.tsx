"use client";

import { usePilot } from "@/lib/client/depth";
import { type Answer, questionPath } from "@/lib/pilot";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/lib/client/auth";
import { taste } from "@/lib/client/taste";
import { listFriends, sendShare, type PublicProfile } from "@/lib/client/social";
import type { FeedItem } from "@/lib/feed/types";
import { CloseIcon } from "../icons";
import { Avatar } from "./Avatar";
import { Loading } from "../Skeleton";

type Props = {
  item: FeedItem;
  question?: Answer;
  response?: string;
  onClose: () => void;
  notify: (message: string) => void;
};

export function ShareSheet({ item, onClose, notify, question, response }: Props) {
  const pilot = usePilot(item.id);
  const shared = question ?? pilot?.call;
  const url = pilot && shared ? window.location.origin + questionPath(pilot, shared) : item.canonicalUrl;
  const title = shared?.question ?? item.title;
  const { status, account } = useAuth();
  const me = status === "signed-in" ? (account?.id ?? null) : null;
  const [friends, setFriends] = useState<PublicProfile[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [includeResponse, setIncludeResponse] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    listFriends(me).then((list) => {
      if (!cancelled) setFriends(list);
    });
    return () => {
      cancelled = true;
    };
  }, [me]);

  const toggle = (id: string) =>
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const send = async () => {
    if (picked.size === 0) return;
    setBusy(true);
    setError(null);
    const problem = await sendShare([...picked], item, note, shared?.key, includeResponse ? response : undefined);
    setBusy(false);
    if (problem) {
      setError(problem);
      return;
    }
    taste.signal("share", item);
    notify(picked.size === 1 ? "Sent to 1 friend" : `Sent to ${picked.size} friends`);
    onClose();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      taste.signal("share", item);
      notify("Link copied");
      onClose();
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  const native = async () => {
    try {
      await navigator.share({ title, url });
      taste.signal("share", item);
      onClose();
    } catch (problem) {
      if (!(problem instanceof DOMException && problem.name === "AbortError")) notify("Could not share this item");
    }
  };

  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const here = typeof window === "undefined" ? "/" : `${window.location.pathname}${window.location.search}`;

  return createPortal(
    <div
      className="sheet-backdrop fixed inset-0 z-[80] flex items-end justify-center bg-black/45 p-2 sm:items-center"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Share"
        onClick={(event) => event.stopPropagation()}
        className="sheet-panel mac-card flex max-h-[85dvh] w-full max-w-md flex-col text-black"
      >
        <div className="mac-tbar !mx-0 flex items-center">
          <button type="button" onClick={onClose} aria-label="Close" className="ml-1 grid size-5 place-items-center border-2 border-black bg-white">
            <CloseIcon size={12} />
          </button>
          <h2 className="mac-title">Share</h2>
        </div>
        <div className="flex flex-col gap-4 overflow-y-auto p-4">
          <p className="line-clamp-2 text-[13px] font-semibold">{title}</p>
          {shared && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copy} className="mac-btn">Copy question</button>
              <a className="mac-btn bg-mac-green" target="_blank" rel="noopener noreferrer"
                href={"https://wa.me/?text=" + encodeURIComponent(title + " " + url)}>WhatsApp ↗</a>
              {canNativeShare && <button type="button" onClick={native} className="mac-btn">More options</button>}
            </div>
          )}

          {status !== "disabled" && (
            <section aria-label="Send to friends" className="flex flex-col gap-2">
              <h3 className="text-[14px] font-bold">Send to friends</h3>
              {status === "loading" && <Loading />}
              {status === "signed-out" && (
                <p className="text-[13px]">
                  <Link href={`/login?next=${encodeURIComponent(here)}`} className="font-semibold underline">
                    Sign in
                  </Link>{" "}
                  to send posts to your friends.
                </p>
              )}
              {me && friends === null && <Loading />}
              {me && friends?.length === 0 && (
                <p className="text-[13px]">
                  No friends yet. Friends are people you follow who follow you back.{" "}
                  <Link href="/search?tab=people" className="font-semibold underline">
                    Find people
                  </Link>
                </p>
              )}
              {me && friends && friends.length > 0 && (
                <>
                  <ul className="max-h-56 divide-y-2 divide-dotted divide-black overflow-y-auto border-2 border-black">
                    {friends.map((friend) => {
                      const name = friend.displayName ?? friend.username ?? "Friend";
                      return (
                        <li key={friend.id}>
                          <label className="flex cursor-pointer items-center gap-3 bg-white px-3 py-2 hover:bg-[#f0f0f0]">
                            <Avatar id={friend.id} name={name} avatarUrl={friend.avatarUrl} size={32} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[14px] font-semibold">{name}</span>
                              {friend.username && <span className="block truncate text-[13px] text-mute">@{friend.username}</span>}
                            </span>
                            <input
                              type="checkbox"
                              checked={picked.has(friend.id)}
                              onChange={() => toggle(friend.id)}
                              className="size-5 accent-black"
                              aria-label={`Send to ${name}`}
                            />
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                  {response && (
                    <label className="flex items-start gap-2 border border-black p-2 text-sm">
                      <input type="checkbox" checked={includeResponse} className="mt-1 accent-black"
                        onChange={e => setIncludeResponse(e.target.checked)} />
                      <span>Include my guess and reason for these friends after they reveal the answer
                        <span className="block font-semibold break-words">{response}</span>
                      </span>
                    </label>
                  )}
                  <input
                    value={note}
                    maxLength={280}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder={shared ? "Note visible before reveal (optional)" : "Add a note (optional)"}
                    className="mac-input"
                    aria-label="Note"
                  />
                  <button type="button" onClick={send} disabled={busy || picked.size === 0} className="mac-btn mac-btn-default w-fit">
                    {busy ? "Sending..." : picked.size > 1 ? `Send to ${picked.size}` : "Send"}
                  </button>
                  {error && (
                    <p role="alert" className="text-[13px] font-semibold text-mac-red">
                      {error}
                    </p>
                  )}
                </>
              )}
            </section>
          )}

          {!shared && <section aria-label="Other ways to share" className="flex flex-wrap gap-3 border-t-2 border-dotted border-black pt-4">
            <button type="button" onClick={copy} className="mac-btn">
              Copy link
            </button>
            {canNativeShare && (
              <button type="button" onClick={native} className="mac-btn">
                More options
              </button>
            )}
          </section>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
