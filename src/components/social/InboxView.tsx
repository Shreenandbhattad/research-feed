"use client";

import { pilotFor, questionPath, steps } from "@/lib/pilot";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/client/auth";
import { libraryActions, useLibrary } from "@/lib/client/library";
import { deleteShare, loadInbox, markRead, type Share } from "@/lib/client/social";
import { type FeedItem } from "@/lib/feed/types";
import { timeAgo } from "@/lib/social/time";
import { profilePath } from "@/lib/social/username";
import { useToast } from "../desktop/Toast";
import { Cover } from "../feed/Cover";
import { Panel } from "../settings/Panel";
import { Avatar } from "./Avatar";
import { Loading } from "../Skeleton";

const READ_AFTER_MS = 1200;

function showsImage(url: string | null): url is string {
  if (!url) return false;
  if (url.startsWith("/")) return true;
  try {
    return new URL(url).hostname.endsWith(".alphaxiv.org");
  } catch {
    return false;
  }
}

function watchHref(item: FeedItem): string | null {
  if (!item.explainer) return null;
  return `/reels?start=${encodeURIComponent(item.id)}`;
}

export function InboxView() {
  const { status, account } = useAuth();
  const me = status === "signed-in" ? (account?.id ?? null) : null;
  const notify = useToast();
  const { saved } = useLibrary();
  const [shares, setShares] = useState<Share[] | null>(null);

  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    loadInbox(me).then((list) => {
      if (!cancelled) setShares(list);
    });
    return () => {
      cancelled = true;
    };
  }, [me]);

  useEffect(() => {
    const unread = (shares ?? []).filter((share) => !share.readAt).map((share) => share.id);
    if (unread.length === 0) return;
    const timer = setTimeout(() => void markRead(unread), READ_AFTER_MS);
    return () => clearTimeout(timer);
  }, [shares]);

  if (status === "loading") {
    return (
      <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
        <Panel title="Shared with you">
          <Loading />
        </Panel>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
        <Panel title="Shared with you">
          <p className="text-[14px]">Sign in to see posts your friends send you.</p>
          <Link href="/login?next=/inbox" className="mac-btn mac-btn-default mt-3">
            Sign in
          </Link>
        </Panel>
      </div>
    );
  }

  return (
    <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
      <Panel title="Shared with you">
        {shares === null && <Loading />}
        {shares?.length === 0 && (
          <div className="flex flex-col items-start gap-3">
            <p className="text-[14px]">Nothing yet. When a friend sends you a post, it shows up here.</p>
            <Link href="/search?tab=people" className="mac-btn">
              Find people
            </Link>
          </div>
        )}
        {shares && shares.length > 0 && (
          <ul className="flex flex-col gap-4">
            {shares.map((share) => {
              const sender = share.sender;
              const senderName = sender?.displayName ?? sender?.username ?? "A friend";
              const poster = share.item.explainer?.poster ?? share.item.thumbnailUrl;
              const pilot = pilotFor(share.item.id);
              const question = pilot && steps(pilot).find(q => q.key === share.questionStep);
              const watch = watchHref(share.item);
              const isSaved = share.item.id in saved;
              return (
                <li key={share.id} className={`border-2 border-black bg-white ${share.readAt ? "" : "outline-2 outline-offset-2 outline-mac-blue"}`}>
                  <div className="flex items-center gap-2 border-b-2 border-dotted border-black px-3 py-2">
                    {sender && <Avatar id={sender.id} name={senderName} avatarUrl={sender.avatarUrl} size={28} />}
                    <p className="min-w-0 flex-1 truncate text-[13px]">
                      {sender?.username ? (
                        <Link href={profilePath(sender.username)} className="font-semibold hover:underline">
                          {senderName}
                        </Link>
                      ) : (
                        <span className="font-semibold">{senderName}</span>
                      )}{" "}
                      sent you a {question ? "question" : "post"}
                    </p>
                    <span className="flex-none text-[13px] text-mute">{timeAgo(share.createdAt)}</span>
                    {!share.readAt && <span className="mac-chip !bg-mac-blue !text-white">New</span>}
                  </div>
                  {share.note && <p className="px-3 pt-2 text-[14px]">&ldquo;{share.note}&rdquo;</p>}
                  <div className="flex gap-3 p-3">
                    <div className="relative aspect-[4/5] w-20 flex-none overflow-hidden border-2 border-black">
                      {showsImage(poster) ? (
                        <Image src={poster} alt="" fill sizes="80px" className="object-cover" />
                      ) : (
                        <Cover item={share.item} compact />
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <p className="line-clamp-3 text-[14px] leading-snug font-semibold">{question?.question ?? share.item.title}</p>
                      <div className="mt-auto flex flex-wrap gap-2">
                        {pilot && question ? (
                          <Link href={questionPath(pilot, question)} className="mac-btn mac-btn-default">
                            {question === pilot.call ? "Make a call" : "Open question"}
                          </Link>
                        ) : watch && (
                          <Link href={watch} className="mac-btn mac-btn-default">
                            Watch
                          </Link>
                        )}
                        <a href={share.item.canonicalUrl} target="_blank" rel="noopener noreferrer" className="mac-btn">
                          Read
                        </a>
                        <button
                          type="button"
                          className="mac-btn"
                          onClick={() => {
                            libraryActions.toggleSave(share.item);
                            notify(isSaved ? "Removed from Saved" : "Saved");
                          }}
                        >
                          {isSaved ? "Saved" : "Save"}
                        </button>
                        <button
                          type="button"
                          className="mac-btn"
                          onClick={async () => {
                            await deleteShare(share.id);
                            setShares((current) => (current ?? []).filter((entry) => entry.id !== share.id));
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
