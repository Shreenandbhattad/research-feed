import type { Metadata } from "next";
import { DiscussionView } from "@/components/discuss/DiscussionView";
import { Desktop } from "@/components/desktop/Desktop";
import { findItem } from "@/lib/feed/catalog";

type Props = { params: Promise<{ id: string }> };

function decode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await findItem(decode((await params).id));
  return { title: item ? `Discuss: ${item.title}` : "Discussion" };
}

export default async function DiscussPage({ params }: Props) {
  const id = decode((await params).id);
  const item = await findItem(id);
  return (
    <Desktop title="Discussion" active="home" closeHref="/">
      <DiscussionView itemId={id} item={item} />
    </Desktop>
  );
}
