import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { PublicProfileView } from "@/components/social/PublicProfileView";
import { normalizeUsername } from "@/lib/social/username";

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${normalizeUsername(decodeURIComponent(username))}` };
}

export default async function UserPage({ params, searchParams }: Props) {
  const [{ username }, { tab }] = await Promise.all([params, searchParams]);
  const handle = normalizeUsername(decodeURIComponent(username));
  return (
    <Desktop title={`@${handle}`} active="profile" closeHref="/">
      <PublicProfileView username={handle} tab={tab === "following" ? "following" : "followers"} />
    </Desktop>
  );
}
