import type { Metadata } from "next";
import { Desktop } from "@/components/desktop/Desktop";
import { Panel } from "@/components/settings/Panel";
import { WhatsNew } from "@/components/settings/WhatsNew";

export const metadata: Metadata = { title: "What's new" };

export default function WhatsNewPage() {
  return (
    <Desktop title="What's new" active="settings" closeHref="/settings">
      <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
        <Panel title="What's new">
          <WhatsNew />
        </Panel>
      </div>
    </Desktop>
  );
}
