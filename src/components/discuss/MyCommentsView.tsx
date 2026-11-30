"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/client/auth";
import { loadMyComments, type MyComment } from "@/lib/client/discuss";
import { discussPath } from "@/lib/discuss/format";
import { KIND_INFO } from "@/lib/discuss/kinds";
import { timeAgo } from "@/lib/social/time";
import { Panel } from "../settings/Panel";
import { Loading } from "../Skeleton";
import { Body } from "./Body";

export function MyCommentsView() {
  const { status, account } = useAuth();
  const me = status === "signed-in" ? (account?.id ?? null) : null;
  const [comments, setComments] = useState<{ me: string; list: MyComment[] } | null>(null);

  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    loadMyComments(me).then((list) => {
      if (!cancelled) setComments({ me, list });
    });
    return () => {
      cancelled = true;
    };
  }, [me]);

  const list = me && comments?.me === me ? comments.list : null;

  return (
    <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
      <Panel title={list ? `Your comments (${list.length})` : "Your comments"}>
        {status === "loading" || (me && list === null) ? (
          <Loading label="Loading your comments" />
        ) : !me ? (
          <div className="flex flex-col items-start gap-2">
            <p className="text-[14px]">Sign in to see everything you have written in discussions.</p>
            <Link href="/login?next=/comments" className="mac-btn mac-btn-default">
              Sign in
            </Link>
          </div>
        ) : list && list.length === 0 ? (
          <div className="flex flex-col items-start gap-2">
            <p className="text-[14px]">You have not commented yet. Open any post and tap Discuss to join in.</p>
            <Link href="/" className="mac-btn">
              Go to the feed
            </Link>
          </div>
        ) : (
          <ol className="flex flex-col gap-4">
            {list?.map((comment) => (
              <li key={comment.id} className="rise-in border-2 border-black bg-white">
                <Link
                  href={discussPath(comment.itemId)}
                  className="block truncate border-b-2 border-dotted border-black px-3 py-2 text-[13px] font-semibold hover:bg-[#f0f0f0]"
                >
                  {comment.itemTitle ?? comment.itemId}
                </Link>
                <div className="px-3 py-2">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[12px] text-mute">
                    {comment.kind !== "comment" && (
                      <span className={`border-2 border-black px-1.5 font-pixel text-[11px] font-bold text-black ${KIND_INFO[comment.kind].chip}`}>
                        {KIND_INFO[comment.kind].label}
                      </span>
                    )}
                    <span>{comment.parentId ? "Reply" : "Comment"}</span>
                    <span>{timeAgo(comment.createdAt)}</span>
                    <span>
                      {comment.score} {Math.abs(comment.score) === 1 ? "point" : "points"}
                    </span>
                  </div>
                  <div className="line-clamp-4">
                    <Body text={comment.body} />
                  </div>
                  <Link href={discussPath(comment.itemId, comment.id)} className="mt-2 inline-block text-[13px] font-semibold text-mac-blue hover:underline">
                    View in discussion
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
