import { filterToSearchParams } from "../feed/filter";
import type { FeedFilter, FeedPage } from "../feed/types";
import type { Profile } from "../reco/profile";
import { EMPTY_SOCIAL, type Social } from "../reco/social";

export async function fetchFeedPage(
  cursor: number,
  limit: number,
  filter: FeedFilter,
  signal?: AbortSignal,
): Promise<FeedPage> {
  const params = filterToSearchParams(filter);
  params.set("cursor", String(cursor));
  params.set("limit", String(limit));
  const response = await fetch(`/api/feed?${params.toString()}`, { signal });
  const body = (await response.json().catch(() => null)) as (FeedPage & { error?: string }) | null;
  if (!response.ok || !body) {
    throw new Error(body?.error ?? `Feed request failed (${response.status})`);
  }
  return body;
}

export async function fetchRankedPage(
  profile: Profile,
  cursor: number,
  limit: number,
  filter: FeedFilter,
  day: number,
  signal?: AbortSignal,
  social: Social = EMPTY_SOCIAL,
  seen: Record<string, number> = {},
  depth: import("../depth").Level = "standard",
): Promise<FeedPage> {
  const response = await fetch("/api/recommend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      profile,
      cursor,
      limit,
      day,
      social,
      seen,
      depth,
      filter: { sourceTypes: filter.sourceTypes, videoOnly: filter.videoOnly, topic: filter.topic },
    }),
    signal,
  });
  const body = (await response.json().catch(() => null)) as (FeedPage & { error?: string }) | null;
  if (!response.ok || !body) throw new Error(body?.error ?? `Feed request failed (${response.status})`);
  return body;
}

export type SeedResult = {
  id: string;
  title: string;
  summary: string;
  topics: string[];
  authors: string[];
  venue: string | null;
  year: number | null;
  source: "catalog" | "openalex";
};

export async function searchSeeds(query: string, signal?: AbortSignal): Promise<SeedResult[]> {
  const response = await fetch(`/api/seed?q=${encodeURIComponent(query)}`, { signal });
  if (!response.ok) return [];
  const body = (await response.json().catch(() => null)) as { results?: SeedResult[] } | null;
  return body?.results ?? [];
}
