import { Desktop } from "@/components/desktop/Desktop";
import { HomeFeed } from "@/components/feed/HomeFeed";
import { getFeedPage } from "@/lib/alphaxiv/feed";
import type { FeedPage } from "@/lib/feed/types";

// The feed is read from alphaXiv at request time (with an in-memory cache),
// so builds never depend on alphaXiv being reachable.
export const dynamic = "force-dynamic";

const PAGE_SIZE = 6;

export default async function Home() {
  let initialPage: FeedPage | null = null;
  let initialError: string | null = null;
  try {
    initialPage = await getFeedPage(0, PAGE_SIZE);
  } catch (error) {
    initialError = error instanceof Error ? error.message : "Could not load the feed";
  }

  return (
    <Desktop title="For You" active="home">
      <HomeFeed initialPage={initialPage} initialError={initialError} pageSize={PAGE_SIZE} />
    </Desktop>
  );
}
