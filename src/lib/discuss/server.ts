import "server-only";
import { feedItemSchema } from "../feed/schema";
import type { FeedItem } from "../feed/types";
import { COMMENT_COLUMNS, toComments } from "./rows";
import type { Comment } from "./tree";

const TIMEOUT_MS = 1500;

async function rest(path: string): Promise<unknown> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const response = await fetch(`${new URL(url).origin}/rest/v1/${path}`, {
      headers: { apikey: key, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export async function fetchDiscussion(itemId: string): Promise<{ comments: Comment[] | null; snapshot: FeedItem | null }> {
  const id = encodeURIComponent(itemId);
  const [rows, items] = await Promise.all([
    rest(`comments?select=${encodeURIComponent(COMMENT_COLUMNS)}&item_id=eq.${id}&order=created_at.asc&limit=2000`),
    rest(`discussion_items?select=item&item_id=eq.${id}&limit=1`),
  ]);
  const first = Array.isArray(items) ? (items[0] as { item?: unknown } | undefined) : undefined;
  const parsed = first ? feedItemSchema.safeParse(first.item) : null;
  return { comments: rows === null ? null : toComments(rows), snapshot: parsed?.success ? parsed.data : null };
}
