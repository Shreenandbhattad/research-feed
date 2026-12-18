import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { SavedQuestions } from "@/components/feed/SavedQuestions";
import { SavedView } from "@/components/library/SavedView";

export const metadata: Metadata = { title: "Saved" };

export default function SavedPage() {
  return (
    <Desktop title="Saved" active="profile" closeHref="/profile">
      <SavedQuestions />
      <SavedView />
    </Desktop>
  );
}
