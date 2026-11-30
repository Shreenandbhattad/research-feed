import { Desktop } from "@/components/desktop/Desktop";
import { HomeFeed } from "@/components/feed/HomeFeed";
import { getRankedPage } from "@/lib/feed/catalog";
import { EMPTY_FILTER, type FeedPage } from "@/lib/feed/types";
import { currentDay, DAY_MS } from "@/lib/reco/config";
import { EMPTY_PROFILE } from "@/lib/reco/profile";

// The feed is read from alphaXiv at request time (with an in-memory cache),
// so builds never depend on alphaXiv being reachable.
export const dynamic = "force-dynamic";

const PAGE_SIZE = 6;

export default async function Home() {
  let initialPage: FeedPage | null = null;
  let initialError: string | null = null;
  try {
    const day = currentDay();
    initialPage = await getRankedPage(EMPTY_PROFILE, 0, PAGE_SIZE, EMPTY_FILTER, day, day * DAY_MS);
  } catch (error) {
    initialError = error instanceof Error ? error.message : "Could not load the feed";
  }

  return (
    <Desktop title="For You" active="home">
      <HomeFeed initialPage={initialPage} initialError={initialError} pageSize={PAGE_SIZE} />
    </Desktop>
  );
}
