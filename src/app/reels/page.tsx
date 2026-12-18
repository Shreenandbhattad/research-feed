import type { Metadata } from "next";
import { Wallpaper } from "@/components/desktop/Wallpaper";
import { Feed } from "@/components/Feed";
import { pilotPage } from "@/lib/feed/reading";
import { getFeedPage, getFeedPageAt } from "@/lib/feed/catalog";
import { VIDEO_FILTER, type FeedFilter, type FeedPage } from "@/lib/feed/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Reels" };

const PAGE_SIZE = 4;
const MAX_ID_LENGTH = 300;

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Reels({ searchParams }: Props) {
  const { start, similar } = await searchParams;
  const similarTo = typeof similar === "string" && similar !== "" && similar.length <= MAX_ID_LENGTH ? similar : null;
  const filter: FeedFilter = { ...VIDEO_FILTER, similarTo };
  let initialPage: FeedPage | null = similarTo ? null : pilotPage(true, typeof start === "string" ? start : undefined);
  let initialError: string | null = null;
  try {
    initialPage ??=
      typeof start === "string" && start !== ""
        ? await getFeedPageAt(start, PAGE_SIZE, filter)
        : await getFeedPage(0, PAGE_SIZE, filter);
  } catch (error) {
    initialError = error instanceof Error ? error.message : "Could not load reels";
  }

  return (
    <>
      <Wallpaper />
      <Feed
        key={similarTo ?? "all"}
        initialPage={initialPage}
        initialError={initialError}
        pageSize={PAGE_SIZE}
        filter={filter}
      />
    </>
  );
}
