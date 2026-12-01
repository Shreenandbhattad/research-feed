import { z } from "zod";

export type Social = {
  items: Record<string, string[]>;
  topics: Record<string, number>;
};

export type FriendLike = { itemId: string; friend: string; topics: string[]; at: number };

export const EMPTY_SOCIAL: Social = { items: {}, topics: {} };

export const MAX_SOCIAL_ITEMS = 200;
const NAMES_PER_ITEM = 3;
const MAX_TOPICS = 40;
const TOPIC_HALF_LIFE_DAYS = 30;
const DAY_MS = 86_400_000;

export function buildSocial(likes: FriendLike[], now: number): Social {
  const items = new Map<string, Set<string>>();
  const topics = new Map<string, number>();
  const sorted = [...likes].sort((a, b) => b.at - a.at);
  for (const like of sorted) {
    const names = items.get(like.itemId) ?? new Set<string>();
    if (!items.has(like.itemId) && items.size >= MAX_SOCIAL_ITEMS) continue;
    names.add(like.friend);
    items.set(like.itemId, names);
    const fade = 0.5 ** (Math.max(0, now - like.at) / (TOPIC_HALF_LIFE_DAYS * DAY_MS));
    like.topics.slice(0, 3).forEach((topic, index) => {
      topics.set(topic, (topics.get(topic) ?? 0) + fade * (index === 0 ? 1 : 0.6));
    });
  }
  const peak = Math.max(0, ...topics.values());
  const topTopics = [...topics.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_TOPICS)
    .map(([topic, weight]) => [topic, peak > 0 ? Math.round((weight / peak) * 1000) / 1000 : 0] as const);
  return {
    items: Object.fromEntries([...items.entries()].map(([id, names]) => [id, [...names].slice(0, NAMES_PER_ITEM)])),
    topics: Object.fromEntries(topTopics),
  };
}

export const socialSchema = z
  .object({
    items: z
      .record(z.string().max(200), z.array(z.string().min(1).max(60)).min(1).max(NAMES_PER_ITEM))
      .refine((value) => Object.keys(value).length <= MAX_SOCIAL_ITEMS),
    topics: z
      .record(z.string().max(120), z.number().finite().min(0).max(1))
      .refine((value) => Object.keys(value).length <= MAX_TOPICS),
  })
  .default(EMPTY_SOCIAL);

export function friendsPhrase(names: string[], total: number): string {
  const first = names[0] ?? "a friend";
  const others = total - 1;
  if (others <= 0) return `Liked by ${first}`;
  return `Liked by ${first} and ${others} other friend${others === 1 ? "" : "s"}`;
}
