import { Desktop } from "@/components/desktop/Desktop";
import { HomeFeed } from "@/components/feed/HomeFeed";
import { pilotPage } from "@/lib/feed/reading";

const PAGE_SIZE = 6;

export default function Home() {
  return (
    <Desktop title="For You" active="home">
      <HomeFeed initialPage={pilotPage()} initialError={null} pageSize={PAGE_SIZE} />
    </Desktop>
  );
}
