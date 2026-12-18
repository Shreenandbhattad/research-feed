"use client";

import { useDepth } from "@/lib/client/depth";
import { initialDepth } from "@/lib/depth";
import { DepthControl } from "../desktop/DepthControl";
import Link from "next/link";
import { RELEASES } from "@/lib/changelog/releases";
import { signOut, useAuth } from "@/lib/client/auth";
import { libraryActions, useLibrary } from "@/lib/client/library";
import { useToast } from "../desktop/Toast";
import { Panel } from "./Panel";
import { Rows } from "./Rows";
import { TastePanel } from "./TastePanel";

function Account() {
  const { status, account } = useAuth();
  const notify = useToast();
  if (status === "loading") return <p className="text-[13px] text-mute">Checking...</p>;
  if (status === "disabled") {
    return <p className="text-[13px] text-mute">Accounts are not switched on for this site yet. Your library stays in this browser.</p>;
  }
  if (status !== "signed-in" || !account) {
    return (
      <>
        <p className="text-[14px]">Sign in to keep your library on every device, follow friends and send them posts.</p>
        <Link href="/login?next=/settings" className="mac-btn mac-btn-default mt-3">
          Sign in
        </Link>
      </>
    );
  }
  return (
    <>
      <p className="text-[14px]">
        Signed in as <span className="font-semibold">{account.email ?? account.name}</span>
        <span className="mac-chip ml-2">{account.provider === "google" ? "Google" : "Email code"}</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={async () => {
            await signOut();
            notify("Signed out");
          }}
          className="mac-btn"
        >
          Sign out
        </button>
      </div>
    </>
  );
}

export function SettingsView() {
  const { level, store } = useDepth();
  const { hidden } = useLibrary();
  const notify = useToast();

  const clear = () => {
    if (!window.confirm("Clear everything you saved, liked and hid on this device?")) return;
    libraryActions.clear();
    notify("Library cleared");
  };

  return (
    <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
      <Panel title="Account">
        <Account />
      </Panel>

      <Panel title="Reading depth">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <DepthControl />
          <span>Current level · {level}</span>
          <button className="ml-auto underline" onClick={() => store.set(initialDepth)}>Reset depth</button>
        </div>
        <p className="mt-3 text-sm leading-relaxed">Quick favors explainers. Deep favors original papers. Standard mixes both. The three featured stories also change their summaries and questions.</p>
        <p className="mt-2 text-sm leading-relaxed">Auto moves up after two correct calls or down after two misses on different questions at your level. Skips don’t count. Your level and progress stay on this device for this account. Choose a fixed level to stop adjustments.</p>
      </Panel>
      <Panel title="Your feed">
        <TastePanel />
        <div className="mt-5 border-t-2 border-dotted border-black pt-4">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="mac-btn"
              disabled={hidden.length === 0}
              onClick={() => {
                libraryActions.unhideAll();
                notify("Hidden posts are back in your feed");
              }}
            >
              Show hidden posts{hidden.length > 0 ? ` (${hidden.length})` : ""}
            </button>
            <button type="button" className="mac-btn" onClick={clear}>
              Clear library
            </button>
          </div>
        </div>
      </Panel>


      <Panel title="More">
        <Rows
          rows={[
            { label: "Desktop picture", href: "/settings/desktop" },
            { label: "What's new", detail: `Version ${RELEASES[0]?.version ?? ""}`, href: "/settings/whats-new" },
            { label: "Founders", href: "/settings/founders" },
            { label: "Research and data", href: "/settings/research" },
          ]}
        />
      </Panel>
    </div>
  );
}
