"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/client/auth";
import { deleteComment, editComment, loadDiscussion, loadMyVotes, postComment, setCount, setVote } from "@/lib/client/discuss";
import { KIND_INFO, KINDS, type Kind } from "@/lib/discuss/kinds";
import { discussPath } from "@/lib/discuss/format";
import { buildTree, compare, countByKind, findNode, nextVote, SORT_LABELS, SORTS, type Comment, type Sort } from "@/lib/discuss/tree";
import { SANDBOX_PROVIDER, SOURCE_STATUS_LABELS, type FeedItem } from "@/lib/feed/types";
import { formatCount, formatDate } from "@/lib/format";
import { useToast } from "../desktop/Toast";
import { Panel } from "../settings/Panel";
import { CommentCard, CommentNode, type CommentActions } from "./CommentNode";
import { Loading } from "../Skeleton";
import { WriteButton } from "./WriteButton";

function watchHref(item: FeedItem): string | null {
  if (!item.explainer) return null;
  const sandbox = item.origin.provider === SANDBOX_PROVIDER ? "mode=sandbox&" : "";
  return `/reels?${sandbox}start=${encodeURIComponent(item.id)}`;
}

export function DiscussionView({
  itemId,
  item: initialItem,
  initialComments,
}: {
  itemId: string;
  item: FeedItem | null;
  initialComments: Comment[] | null;
}) {
  const router = useRouter();
  const { status, account } = useAuth();
  const me = status === "signed-in" ? (account?.id ?? null) : null;
  const notify = useToast();
  const [snapshot, setSnapshot] = useState<FeedItem | null>(null);
  const [comments, setComments] = useState<Comment[] | null>(initialComments);
  const [votes, setVotes] = useState<Map<string, 1 | -1>>(new Map());
  const [sort, setSort] = useState<Sort>("top");
  const [filter, setFilter] = useState<Kind | "all">("all");
  const [focusId, setFocusId] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const item = initialItem ?? snapshot;
  const signInHref = `/login?next=${encodeURIComponent(discussPath(itemId))}`;

  useEffect(() => {
    if (status === "loading") return;
    let cancelled = false;
    loadDiscussion(itemId).then((result) => {
      if (cancelled) return;
      setSnapshot(result.snapshot);
      setComments(result.comments);
      setCount(itemId, result.comments.length);
      const hash = window.location.hash;
      if (hash.startsWith("#c-")) {
        const id = hash.slice(3);
        setHighlight(id);
        const target = result.comments.find((comment) => comment.id === id);
        if (target && target.depth >= 6) setFocusId(target.parentId);
        setTimeout(() => document.getElementById(`c-${id}`)?.scrollIntoView({ block: "center" }), 150);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [itemId, status]);

  useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash;
      if (!hash.startsWith("#c-")) return;
      const id = hash.slice(3);
      setFilter("all");
      setHighlight(id);
      setTimeout(() => document.getElementById(`c-${id}`)?.scrollIntoView({ block: "center" }), 100);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const commentIds = useMemo(() => (comments ?? []).map((comment) => comment.id).join(","), [comments]);
  useEffect(() => {
    if (!me || !commentIds) return;
    let cancelled = false;
    loadMyVotes(commentIds.split(",")).then((found) => {
      if (!cancelled) setVotes(found);
    });
    return () => {
      cancelled = true;
    };
  }, [me, commentIds]);

  const replace = (next: Comment) =>
    setComments((current) => (current ?? []).map((comment) => (comment.id === next.id ? { ...next, score: comment.score } : comment)));

  const add = useCallback(
    async (parentId: string | null, body: string, kind: Kind): Promise<string | null> => {
      if (!item) return "This post is no longer available.";
      const result = await postComment({ item, parentId, body, kind });
      if (result.error || !result.comment) return result.error ?? "Could not post.";
      const posted = result.comment;
      setComments((current) => [...(current ?? []), posted]);
      setHighlight(posted.id);
      setTimeout(() => document.getElementById(`c-${posted.id}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 150);
      return null;
    },
    [item],
  );

  const actions: CommentActions = {
    me,
    signInHref,
    votes,
    highlight,
    reply: (parentId, body, kind) => add(parentId, body, kind),
    edit: async (id, body, kind) => {
      const result = await editComment(id, body, kind);
      if (result.comment) replace(result.comment);
      return result.error;
    },
    remove: async (id) => {
      const result = await deleteComment(id);
      if (result.comment) replace(result.comment);
      if (result.error) notify(result.error);
      return result.error;
    },
    vote: (comment, pressed) => {
      if (!me) {
        router.push(signInHref);
        return;
      }
      const current = votes.get(comment.id) ?? 0;
      const next = nextVote(current, pressed);
      const apply = (value: number, delta: number) => {
        setVotes((map) => {
          const copy = new Map(map);
          if (value === 0) copy.delete(comment.id);
          else copy.set(comment.id, value as 1 | -1);
          return copy;
        });
        setComments((list) => (list ?? []).map((entry) => (entry.id === comment.id ? { ...entry, score: entry.score + delta } : entry)));
      };
      apply(next, next - current);
      setVote(comment.id, current, next).then((problem) => {
        if (problem) {
          apply(current, current - next);
          notify(problem);
        }
      });
    },
    share: async (id) => {
      const url = `${window.location.origin}${discussPath(itemId, id)}`;
      try {
        await navigator.clipboard.writeText(url);
        notify("Link to comment copied");
      } catch {
        window.prompt("Copy this link", url);
      }
    },
    focus: (id) => {
      setFocusId(id);
      window.scrollTo({ top: 0 });
    },
  };

  const tree = useMemo(() => buildTree(comments ?? [], sort), [comments, sort]);
  const kindCounts = useMemo(() => countByKind(comments ?? []), [comments]);
  const focused = focusId ? findNode(tree, focusId) : null;
  const filtered = useMemo(
    () => (filter === "all" ? [] : (comments ?? []).filter((comment) => !comment.deletedAt && comment.kind === filter).sort(compare(sort))),
    [comments, filter, sort],
  );
  const live = (comments ?? []).filter((comment) => !comment.deletedAt).length;

  if (!item && comments !== null && comments.length === 0) {
    return (
      <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
        <Panel title="Discussion">
          <p className="text-[14px]">This post is no longer in the feed, and nobody has discussed it yet.</p>
          <Link href="/" className="mac-btn mt-3">
            Back to the feed
          </Link>
        </Panel>
      </div>
    );
  }

  const watch = item ? watchHref(item) : null;

  const scrollToComment = (id: string) =>
    setTimeout(() => document.getElementById(`c-${id}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 120);

  return (
    <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 pb-24 sm:p-5 sm:pb-28">
      <Panel title={comments === null ? "Discussion" : `${live} ${live === 1 ? "comment" : "comments"}`}>
        {item && (
          <a href="#about-paper" className="mb-3 block truncate text-[13px] text-mute hover:underline">
            On: <span className="font-semibold text-black">{item.title}</span>
          </a>
        )}
        <div className="flex flex-col gap-3">
          <div role="tablist" aria-label="Sort" className="flex gap-1.5">
            {SORTS.map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={sort === value}
                onClick={() => setSort(value)}
                className={`border-2 border-black px-2.5 py-0.5 font-pixel text-[13px] font-bold transition-colors ${sort === value ? "bg-black text-white" : "bg-white"}`}
              >
                {SORT_LABELS[value]}
              </button>
            ))}
          </div>
          <div aria-label="Filter by label" className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={filter === "all"}
              onClick={() => setFilter("all")}
              className={`border-2 border-black px-2 py-0.5 font-pixel text-[12px] font-bold ${filter === "all" ? "bg-black text-white" : "bg-white"}`}
            >
              All
            </button>
            {KINDS.filter((kind) => kind !== "comment").map((kind) => (
              <button
                key={kind}
                type="button"
                aria-pressed={filter === kind}
                onClick={() => {
                  setFocusId(null);
                  setFilter(filter === kind ? "all" : kind);
                }}
                className={`border-2 border-black px-2 py-0.5 font-pixel text-[12px] font-bold ${
                  filter === kind ? `${KIND_INFO[kind].chip} shadow-[2px_2px_0_#000]` : "bg-white"
                }`}
              >
                {KIND_INFO[kind].label} {kindCounts[kind]}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          {comments === null ? (
            <Loading label="Loading comments" />
          ) : filter !== "all" ? (
            filtered.length === 0 ? (
              <p className="text-[13px] text-mute">No {KIND_INFO[filter].label.toLowerCase()} posts yet.</p>
            ) : (
              <ol className="flex flex-col gap-5">
                {filtered.map((comment) => (
                  <li key={comment.id} className="rise-in border-b-2 border-dotted border-black/40 pb-4">
                    <CommentCard comment={comment} actions={actions} />
                    {comment.parentId && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilter("all");
                          setFocusId(comment.depth >= 6 ? comment.parentId : null);
                          setHighlight(comment.id);
                          scrollToComment(comment.id);
                        }}
                        className="mt-2 text-[12px] font-semibold text-mac-blue hover:underline"
                      >
                        View in thread
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            )
          ) : focused ? (
            <>
              <button type="button" onClick={() => setFocusId(null)} className="mac-btn mb-4">
                Back to all comments
              </button>
              <CommentNode node={{ ...focused, depth: 0 }} actions={actions} />
            </>
          ) : tree.length === 0 ? (
            <div className="flex flex-col items-start gap-2 py-2">
              <p className="font-pixel text-[16px] font-bold">No comments yet</p>
              <p className="text-[14px] text-mute">Start with a question, a critique or an insight. Tap the pen to write.</p>
            </div>
          ) : (
            <ol className="flex flex-col gap-6">
              {tree.map((node) => (
                <li key={node.id} className="rise-in">
                  <CommentNode node={node} actions={actions} />
                </li>
              ))}
            </ol>
          )}
        </div>
      </Panel>

      <div id="about-paper" className="scroll-mt-4">
        <Panel title="About the paper">
          {item ? (
            <>
              <p className="text-[12px] text-mute">
                {[item.publisher, item.publishedAt ? formatDate(item.publishedAt) : null, SOURCE_STATUS_LABELS[item.sourceStatus]]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <h1 className="mt-1 font-pixel text-[18px] leading-snug font-bold">{item.title}</h1>
              {item.authors.length > 0 && (
                <p className="mt-1 line-clamp-2 text-[13px] text-mute">{item.authors.map((author) => author.name).join(", ")}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={item.canonicalUrl} target="_blank" rel="noopener noreferrer" className="mac-btn">
                  Read the paper
                </a>
                {watch && (
                  <Link href={watch} className="mac-btn">
                    Watch
                  </Link>
                )}
                {item.community?.discussionUrl && (
                  <a href={item.community.discussionUrl} target="_blank" rel="noopener noreferrer" className="mac-btn">
                    Also on {item.community.name}
                    {item.community.comments !== null ? ` (${formatCount(item.community.comments)})` : ""}
                  </a>
                )}
              </div>
            </>
          ) : (
            <Loading />
          )}
        </Panel>
      </div>

      {status !== "disabled" && status !== "loading" && item && (
        <WriteButton
          signedIn={Boolean(me)}
          signInHref={signInHref}
          onSubmit={async (body, kind) => {
            const problem = await add(null, body, kind);
            if (!problem) {
              setSort("new");
              setFilter("all");
              setFocusId(null);
            }
            return problem;
          }}
        />
      )}
    </div>
  );
}
