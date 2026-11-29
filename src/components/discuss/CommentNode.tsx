"use client";

import Link from "next/link";
import { useState } from "react";
import { KIND_INFO, type Kind } from "@/lib/discuss/kinds";
import type { Comment, Node } from "@/lib/discuss/tree";
import { timeAgo } from "@/lib/social/time";
import { profilePath } from "@/lib/social/username";
import { Avatar } from "../social/Avatar";
import { Body } from "./Body";
import { Composer } from "./Composer";

export type CommentActions = {
  me: string | null;
  signInHref: string;
  votes: Map<string, 1 | -1>;
  highlight: string | null;
  reply: (parentId: string, body: string, kind: Kind) => Promise<string | null>;
  edit: (id: string, body: string, kind: Kind) => Promise<string | null>;
  remove: (id: string) => Promise<string | null>;
  vote: (comment: Comment, pressed: 1 | -1) => void;
  share: (id: string) => void;
  focus: (id: string) => void;
};

const VISIBLE_DEPTH = 6;

export function CommentCard({ comment, actions, children, onToggle, collapsed, replies }: {
  comment: Comment;
  actions: CommentActions;
  children?: React.ReactNode;
  onToggle?: () => void;
  collapsed?: boolean;
  replies?: number;
}) {
  const [mode, setMode] = useState<"idle" | "reply" | "edit">("idle");
  const deleted = Boolean(comment.deletedAt);
  const name = deleted ? "deleted" : (comment.author?.displayName ?? comment.author?.username ?? "Someone");
  const mine = actions.me === comment.authorId && !deleted;
  const myVote = actions.votes.get(comment.id) ?? 0;

  return (
    <article id={`c-${comment.id}`} className={`scroll-mt-20 ${actions.highlight === comment.id ? "bg-mac-note/60 outline-2 outline-offset-2 outline-mac-blue" : ""}`}>
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand thread" : "Collapse thread"}
            className="grid size-5 place-items-center border-2 border-black bg-white font-mono text-[12px] leading-none font-bold"
          >
            {collapsed ? "+" : "-"}
          </button>
        )}
        {!deleted && comment.author && <Avatar id={comment.author.id} name={name} avatarUrl={comment.author.avatarUrl} size={24} />}
        {!deleted && comment.author?.username ? (
          <Link href={profilePath(comment.author.username)} className="text-[13px] font-semibold hover:underline">
            {name}
          </Link>
        ) : (
          <span className="text-[13px] font-semibold text-mute">{name}</span>
        )}
        {!deleted && comment.kind !== "comment" && (
          <span className={`border-2 border-black px-1.5 font-pixel text-[11px] font-bold ${KIND_INFO[comment.kind].chip}`}>
            {KIND_INFO[comment.kind].label}
          </span>
        )}
        <span className="text-[12px] text-mute">{timeAgo(comment.createdAt)}</span>
        {comment.editedAt && !deleted && <span className="text-[12px] text-mute">edited</span>}
        {collapsed && replies ? <span className="text-[12px] text-mute">({replies} {replies === 1 ? "reply" : "replies"} hidden)</span> : null}
      </header>

      {!collapsed && (
        <>
          <div className="mt-1.5 pl-0.5">
            {mode === "edit" ? (
              <Composer
                initialBody={comment.body}
                initialKind={comment.kind}
                submitLabel="Save"
                autoFocus
                compact
                onCancel={() => setMode("idle")}
                onSubmit={async (body, kind) => {
                  const problem = await actions.edit(comment.id, body, kind);
                  if (!problem) setMode("idle");
                  return problem;
                }}
              />
            ) : deleted ? (
              <p className="text-[14px] text-mute italic">This comment was deleted.</p>
            ) : (
              <Body text={comment.body} />
            )}
          </div>

          {!deleted && mode !== "edit" && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[12px] font-semibold">
              <div className="flex items-center border-2 border-black bg-white">
                <button
                  type="button"
                  onClick={() => actions.vote(comment, 1)}
                  aria-label="Upvote"
                  aria-pressed={myVote === 1}
                  className={`px-1.5 py-0.5 ${myVote === 1 ? "bg-mac-orange" : "hover:bg-[#eee]"}`}
                >
                  ▲
                </button>
                <span className="min-w-6 px-1 text-center font-pixel text-[13px]" aria-label={`Score ${comment.score}`}>
                  {comment.score}
                </span>
                <button
                  type="button"
                  onClick={() => actions.vote(comment, -1)}
                  aria-label="Downvote"
                  aria-pressed={myVote === -1}
                  className={`px-1.5 py-0.5 ${myVote === -1 ? "bg-mac-blue text-white" : "hover:bg-[#eee]"}`}
                >
                  ▼
                </button>
              </div>
              {actions.me ? (
                <button type="button" onClick={() => setMode(mode === "reply" ? "idle" : "reply")} className="px-2 py-0.5 hover:underline">
                  Reply
                </button>
              ) : (
                <Link href={actions.signInHref} className="px-2 py-0.5 hover:underline">
                  Reply
                </Link>
              )}
              <button type="button" onClick={() => actions.share(comment.id)} className="px-2 py-0.5 hover:underline">
                Share
              </button>
              {mine && (
                <>
                  <button type="button" onClick={() => setMode("edit")} className="px-2 py-0.5 hover:underline">
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm("Delete this comment? Replies stay.")) await actions.remove(comment.id);
                    }}
                    className="px-2 py-0.5 text-mac-red hover:underline"
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          )}

          {mode === "reply" && (
            <div className="mt-2 border-l-2 border-black pl-3">
              <Composer
                autoFocus
                compact
                submitLabel="Reply"
                onCancel={() => setMode("idle")}
                onSubmit={async (body, kind) => {
                  const problem = await actions.reply(comment.id, body, kind);
                  if (!problem) setMode("idle");
                  return problem;
                }}
              />
            </div>
          )}
          {children}
        </>
      )}
    </article>
  );
}

export function CommentNode({ node, actions }: { node: Node; actions: CommentActions }) {
  const [collapsed, setCollapsed] = useState(false);
  const hiddenDeeper = node.depth >= VISIBLE_DEPTH && node.children.length > 0;
  return (
    <CommentCard
      comment={node}
      actions={actions}
      collapsed={collapsed}
      replies={node.replies}
      onToggle={() => setCollapsed((value) => !value)}
    >
      {hiddenDeeper ? (
        <button type="button" onClick={() => actions.focus(node.id)} className="mt-2 text-[13px] font-semibold text-mac-blue hover:underline">
          Continue this thread ({node.replies} more)
        </button>
      ) : (
        node.children.length > 0 && (
          <ol className="mt-3 flex flex-col gap-4 border-l-2 border-dotted border-black/50 pl-3">
            {node.children.map((child) => (
              <li key={child.id}>
                <CommentNode node={child} actions={actions} />
              </li>
            ))}
          </ol>
        )
      )}
    </CommentCard>
  );
}
