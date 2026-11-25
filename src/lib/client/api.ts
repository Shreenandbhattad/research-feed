import { filterToSearchParams } from "../feed/filter";
import type { FeedFilter, FeedPage } from "../feed/types";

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
