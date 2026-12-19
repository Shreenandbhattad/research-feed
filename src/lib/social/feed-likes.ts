import { toProfile, type PublicProfile } from "../client/profile-row";

export type FeedLike = { itemId: string; friend: PublicProfile; at: number };

export function followerLikes(rows: unknown): FeedLike[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row) => {
    const friend = toProfile(row);
    const at = Date.parse(row?.created_at);
    if (!friend || !Number.isFinite(at) || typeof row.item_id !== "string" || !row.item_id) return [];
    return [{ friend, itemId: row.item_id, at }];
  });
}

export function indexFeedLikes(viewer: string, likes: FeedLike[]) {
  const index = new Map<string, PublicProfile[]>();
  for (const { friend, itemId } of [...likes].sort((a, b) => b.at - a.at)) {
    if (friend.id === viewer) continue;
    const people = index.get(itemId) ?? [];
    if (!people.some((p) => p.id === friend.id)) people.push(friend);
    index.set(itemId, people);
  }
  return index;
}
