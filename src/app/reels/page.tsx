import type { Metadata } from "next";
import { Wallpaper } from "@/components/desktop/Wallpaper";
import { Feed } from "@/components/Feed";
import { getFeedPage, getFeedPageAt } from "@/lib/alphaxiv/feed";
import { VIDEO_FILTER, type FeedPage } from "@/lib/feed/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Reels" };

const PAGE_SIZE = 4;

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Reels({ searchParams }: Props) {
  const { start } = await searchParams;
  let initialPage: FeedPage | null = null;
  let initialError: string | null = null;
  try {
    initialPage =
      typeof start === "string" && start !== ""
        ? await getFeedPageAt(start, PAGE_SIZE, VIDEO_FILTER)
        : await getFeedPage(0, PAGE_SIZE, VIDEO_FILTER);
  } catch (error) {
    initialError = error instanceof Error ? error.message : "Could not load reels";
  }

  return (
    <>
      <Wallpaper />
      <Feed initialPage={initialPage} initialError={initialError} pageSize={PAGE_SIZE} filter={VIDEO_FILTER} />
    </>
  );
}
