import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { StudioView } from "@/components/studio/StudioView";

export const metadata: Metadata = { title: "Studio" };

export default function StudioPage() {
  return (
    <Desktop title="Studio" active="studio" closeHref="/">
      <StudioView />
    </Desktop>
  );
}
