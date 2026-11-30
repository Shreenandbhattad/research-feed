import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { MyCommentsView } from "@/components/discuss/MyCommentsView";

export const metadata: Metadata = { title: "Your comments" };

export default function CommentsPage() {
  return (
    <Desktop title="Your comments" active="profile" closeHref="/profile">
      <MyCommentsView />
    </Desktop>
  );
}
