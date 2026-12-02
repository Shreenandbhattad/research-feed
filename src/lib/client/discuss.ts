"use client";

import { useCallback, useSyncExternalStore } from "react";
import { feedItemSchema } from "../feed/schema";
import type { FeedItem } from "../feed/types";
import type { Kind } from "../discuss/kinds";
import { COMMENT_COLUMNS, toComment, toComments } from "../discuss/rows";
import type { Comment } from "../discuss/tree";
import { getSupabase } from "./supabase";

const COLUMNS = COMMENT_COLUMNS;
const NOT_SET_UP = "Accounts are not set up on this site yet.";

type Row = Record<string, unknown>;

function problem(error: { code?: string; message: string }): string {
  if (error.code === "P0001") return error.message;
  if (error.code === "23514") return "Write something first, up to 10,000 characters.";
  if (error.code === "42501" || /row-level security/i.test(error.message)) return "Sign in to join the discussion.";
  return "Something went wrong. Try again.";
}

export { toComment };

export async function loadDiscussion(itemId: string): Promise<{ snapshot: FeedItem | null; comments: Comment[] }> {
  const supabase = await getSupabase();
  if (!supabase) return { snapshot: null, comments: [] };
  const [items, rows] = await Promise.all([
    supabase.from("discussion_items").select("item").eq("item_id", itemId).maybeSingle(),
    supabase.from("comments").select(COLUMNS).eq("item_id", itemId).order("created_at", { ascending: true }).limit(2000),
  ]);
  const parsed = items.data ? feedItemSchema.safeParse((items.data as Row).item) : null;
  const comments = toComments(rows.data);
  return { snapshot: parsed?.success ? parsed.data : null, comments };
}

export type MyComment = Comment & { itemTitle: string | null };

export async function loadMyComments(me: string): Promise<MyComment[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data } = await supabase
    .from("comments")
    .select(COLUMNS)
    .eq("author_id", me)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(300);
  const comments = toComments(data);
  const ids = [...new Set(comments.map((comment) => comment.itemId))];
  const titles = new Map<string, string>();
  for (let start = 0; start < ids.length; start += 100) {
    const { data: items } = await supabase
      .from("discussion_items")
      .select("item_id, item")
      .in("item_id", ids.slice(start, start + 100));
    for (const row of (items ?? []) as Row[]) {
      const item = row.item as Row | null;
      if (typeof row.item_id === "string" && item && typeof item.title === "string") titles.set(row.item_id, item.title);
    }
  }
  return comments.map((comment) => ({ ...comment, itemTitle: titles.get(comment.itemId) ?? null }));
}

export async function countMyComments(me: string): Promise<number | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { count, error } = await supabase
    .from("comments")
    .select("id", { count: "exact", head: true })
    .eq("author_id", me)
    .is("deleted_at", null);
  return error ? null : (count ?? 0);
}

export async function loadMyVotes(commentIds: string[]): Promise<Map<string, 1 | -1>> {
  const supabase = await getSupabase();
  const votes = new Map<string, 1 | -1>();
  if (!supabase || commentIds.length === 0) return votes;
  for (let start = 0; start < commentIds.length; start += 150) {
    const { data } = await supabase
      .from("comment_votes")
      .select("comment_id, value")
      .in("comment_id", commentIds.slice(start, start + 150));
    for (const row of (data ?? []) as Row[]) {
      if (typeof row.comment_id === "string" && (row.value === 1 || row.value === -1)) votes.set(row.comment_id, row.value);
    }
  }
  return votes;
}

export async function postComment(input: {
  item: FeedItem;
  parentId: string | null;
  body: string;
  kind: Kind;
}): Promise<{ comment: Comment | null; error: string | null }> {
  const supabase = await getSupabase();
  if (!supabase) return { comment: null, error: NOT_SET_UP };
  const ensure = await supabase
    .from("discussion_items")
    .upsert({ item_id: input.item.id, item: input.item }, { onConflict: "item_id", ignoreDuplicates: true });
  if (ensure.error) return { comment: null, error: problem(ensure.error) };
  const { data, error } = await supabase
    .from("comments")
    .insert({ item_id: input.item.id, parent_id: input.parentId, body: input.body, kind: input.kind })
    .select(COLUMNS)
    .single();
  if (error) return { comment: null, error: problem(error) };
  bumpCount(input.item.id);
  return { comment: toComment(data), error: null };
}

export async function editComment(id: string, body: string, kind: Kind): Promise<{ comment: Comment | null; error: string | null }> {
  const supabase = await getSupabase();
  if (!supabase) return { comment: null, error: NOT_SET_UP };
  const { data, error } = await supabase.from("comments").update({ body, kind }).eq("id", id).select(COLUMNS).single();
  if (error) return { comment: null, error: problem(error) };
  return { comment: toComment(data), error: null };
}

export async function deleteComment(id: string): Promise<{ comment: Comment | null; error: string | null }> {
  const supabase = await getSupabase();
  if (!supabase) return { comment: null, error: NOT_SET_UP };
  const { data, error } = await supabase
    .from("comments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .select(COLUMNS)
    .single();
  if (error) return { comment: null, error: problem(error) };
  return { comment: toComment(data), error: null };
}

export async function setVote(commentId: string, current: number, next: -1 | 0 | 1): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  let result;
  if (next === 0) result = await supabase.from("comment_votes").delete().eq("comment_id", commentId);
  else if (current === 0) result = await supabase.from("comment_votes").insert({ comment_id: commentId, value: next });
  else result = await supabase.from("comment_votes").update({ value: next }).eq("comment_id", commentId);
  return result.error ? problem(result.error) : null;
}

const counts = new Map<string, number>();
const queued = new Set<string>();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;

function emit() {
  listeners.forEach((listener) => listener());
}

function bumpCount(itemId: string) {
  counts.set(itemId, (counts.get(itemId) ?? 0) + 1);
  emit();
}

async function flush() {
  timer = null;
  const supabase = await getSupabase();
  const ids = [...queued];
  queued.clear();
  if (!supabase || ids.length === 0) return;
  for (let start = 0; start < ids.length; start += 100) {
    const chunk = ids.slice(start, start + 100);
    const { data } = await supabase.from("discussion_items").select("item_id, comment_count").in("item_id", chunk);
    for (const id of chunk) counts.set(id, 0);
    for (const row of (data ?? []) as Row[]) {
      if (typeof row.item_id === "string" && typeof row.comment_count === "number") counts.set(row.item_id, row.comment_count);
    }
  }
  emit();
}

function request(itemId: string) {
  if (counts.has(itemId) || queued.has(itemId)) return;
  queued.add(itemId);
  timer ??= setTimeout(() => void flush(), 50);
}

export function setCount(itemId: string, value: number) {
  counts.set(itemId, value);
  emit();
}

function subscribeCount(itemId: string, listener: () => void) {
  listeners.add(listener);
  request(itemId);
  return () => {
    listeners.delete(listener);
  };
}

export function useCommentCount(itemId: string): number | null {
  const subscribe = useCallback((listener: () => void) => subscribeCount(itemId, listener), [itemId]);
  return useSyncExternalStore(
    subscribe,
    () => counts.get(itemId) ?? null,
    () => null,
  );
}
