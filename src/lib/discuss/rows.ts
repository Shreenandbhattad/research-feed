import { toProfile } from "../client/profile-row";
import { isKind } from "./kinds";
import type { Comment } from "./tree";

export const COMMENT_COLUMNS =
  "id, item_id, parent_id, author_id, kind, body, depth, score, created_at, edited_at, deleted_at, author:profiles!comments_author_id_fkey(id, username, display_name, avatar_url)";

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

export function toComments(rows: unknown): Comment[] {
  return (Array.isArray(rows) ? rows : []).map(toComment).filter((comment): comment is Comment => comment !== null);
}
