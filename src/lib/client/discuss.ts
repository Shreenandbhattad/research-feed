"use client";

import { useSyncExternalStore } from "react";
import { feedItemSchema } from "../feed/schema";
import type { FeedItem } from "../feed/types";
import { isKind, type Kind } from "../discuss/kinds";
import type { Comment } from "../discuss/tree";
import { toProfile } from "./social";
import { getSupabase } from "./supabase";

const COLUMNS =
  "id, item_id, parent_id, author_id, kind, body, depth, score, created_at, edited_at, deleted_at, author:profiles!comments_author_id_fkey(id, username, display_name, avatar_url)";
const NOT_SET_UP = "Accounts are not set up on this site yet.";

type Row = Record<string, unknown>;

function text(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

export function toComment(row: unknown): Comment | null {
  if (!row || typeof row !== "object") return null;
  const value = row as Row;
  if (typeof value.id !== "string" || typeof value.item_id !== "string" || typeof value.author_id !== "string") return null;
  return {
    id: value.id,
    itemId: value.item_id,
    parentId: text(value.parent_id),
    authorId: value.author_id,
    author: toProfile(value.author),
    kind: isKind(value.kind) ? value.kind : "comment",
    body: typeof value.body === "string" ? value.body : "",
    depth: typeof value.depth === "number" ? value.depth : 0,
    score: typeof value.score === "number" ? value.score : 0,
    createdAt: String(value.created_at ?? ""),
    editedAt: text(value.edited_at),
    deletedAt: text(value.deleted_at),
  };
}

function problem(error: { code?: string; message: string }): string {
  if (error.code === "P0001") return error.message;
  if (error.code === "23514") return "Write something first, up to 10,000 characters.";
  if (error.code === "42501" || /row-level security/i.test(error.message)) return "Sign in to join the discussion.";
  return "Something went wrong. Try again.";
}

export async function loadDiscussion(itemId: string): Promise<{ snapshot: FeedItem | null; comments: Comment[] }> {
  const supabase = getSupabase();
  if (!supabase) return { snapshot: null, comments: [] };
  const [items, rows] = await Promise.all([
    supabase.from("discussion_items").select("item").eq("item_id", itemId).maybeSingle(),
    supabase.from("comments").select(COLUMNS).eq("item_id", itemId).order("created_at", { ascending: true }).limit(2000),
  ]);
  const parsed = items.data ? feedItemSchema.safeParse((items.data as Row).item) : null;
  const comments = ((rows.data ?? []) as unknown[]).map(toComment).filter((comment): comment is Comment => comment !== null);
  return { snapshot: parsed?.success ? parsed.data : null, comments };
}

export async function loadMyVotes(commentIds: string[]): Promise<Map<string, 1 | -1>> {
  const supabase = getSupabase();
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
  const supabase = getSupabase();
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
  const supabase = getSupabase();
  if (!supabase) return { comment: null, error: NOT_SET_UP };
  const { data, error } = await supabase.from("comments").update({ body, kind }).eq("id", id).select(COLUMNS).single();
  if (error) return { comment: null, error: problem(error) };
  return { comment: toComment(data), error: null };
}

export async function deleteComment(id: string): Promise<{ comment: Comment | null; error: string | null }> {
  const supabase = getSupabase();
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
  const supabase = getSupabase();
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
let version = 0;
let timer: ReturnType<typeof setTimeout> | null = null;

function emit() {
  version += 1;
  listeners.forEach((listener) => listener());
}

function bumpCount(itemId: string) {
  counts.set(itemId, (counts.get(itemId) ?? 0) + 1);
  emit();
}

async function flush() {
  timer = null;
  const supabase = getSupabase();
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

export function useCommentCount(itemId: string): number | null {
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      request(itemId);
      return () => {
        listeners.delete(listener);
      };
    },
    () => version,
    () => 0,
  );
  return counts.get(itemId) ?? null;
}
