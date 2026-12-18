import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { ResearchView } from "@/components/settings/ResearchView";

export const metadata: Metadata = { title: "Research and data" };

export default function ResearchPage() {
  return (
    <Desktop title="Research and data" active="settings" closeHref="/settings">
      <ResearchView />
    </Desktop>
  );
}
