import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { WhatsNew } from "@/components/settings/WhatsNew";

export const metadata: Metadata = { title: "What's new" };

export default function WhatsNewPage() {
  return (
    <Desktop title="What's new" active="settings" closeHref="/settings">
      <div className="min-h-full p-3 sm:p-5">
        <WhatsNew />
      </div>
    </Desktop>
  );
}
