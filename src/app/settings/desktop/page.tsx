import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { DesktopPicture } from "@/components/settings/DesktopPicture";

export const metadata: Metadata = { title: "Desktop picture" };

export default function DesktopPicturePage() {
  return (
    <Desktop title="Desktop picture" active="settings" closeHref="/settings">
      <DesktopPicture />
    </Desktop>
  );
}
