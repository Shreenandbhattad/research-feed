import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { InboxView } from "@/components/social/InboxView";

export const metadata: Metadata = { title: "Shared with you" };

export default function InboxPage() {
  return (
    <Desktop title="Shared with you" active="profile" closeHref="/profile">
      <InboxView />
    </Desktop>
  );
}
