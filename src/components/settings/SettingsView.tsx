"use client";
import { useDepth } from "@/lib/client/depth";
import { initialDepth } from "@/lib/depth";
import { DepthControl } from "../desktop/DepthControl";
import { signOut, useAuth } from "@/lib/client/auth";
import { libraryActions, useLibrary } from "@/lib/client/library";
import { useToast } from "../desktop/Toast";
import { ShareLikesToggle } from "../social/FriendTaste";
import { Rows } from "./Rows";
import { TastePanel } from "./TastePanel";

export function SettingsView() {
  const { store } = useDepth();
  const { account } = useAuth();
  const { hidden } = useLibrary();
  const notify = useToast();
  return (
    <div className="account-pane mac-dither grid gap-4 p-3 sm:p-5">
      <section className="account-sheet">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2>Reading depth</h2>
          <DepthControl />
        </div>
        <p>Quick favors explainers. Deep favors original papers. Standard mixes both.</p>
        <details>
          <summary>How Auto works</summary>
          <p>
            Two correct predictions on different questions move you up a level. Two misses move you down. Skips
            don’t count. Progress stays on this device.
          </p>
          <button
            className="mt-2 text-sm underline"
            onClick={() => {
              store.set(initialDepth);
              notify("Reading depth reset");
            }}
          >
            Reset to Auto
          </button>
        </details>
      </section>
      <section className="account-sheet account-options">
        <details>
          <summary>Feed & interests</summary>
          <TastePanel />
          {hidden.length > 0 && (
            <button
              type="button"
              className="mac-btn mt-3"
              onClick={() => {
                libraryActions.unhideAll();
                notify("Hidden posts restored");
              }}
            >
              Restore {hidden.length} hidden posts
            </button>
          )}
        </details>
        <details>
          <summary>Privacy & library</summary>
          {account && <ShareLikesToggle userId={account.id} />}
          <p>Clear saved posts, likes and hidden posts from your library.</p>
          <button
            className="mt-2 text-sm font-semibold text-[#9b2924] underline"
            onClick={() => {
              if (window.confirm("Clear all saved posts, likes and hidden posts from your library?")) {
                libraryActions.clear();
                notify("Library cleared");
              }
            }}
          >
            Clear library…
          </button>
        </details>
        <Rows rows={[{ label: "Desktop picture", href: "/settings/desktop" }]} />
      </section>
      <section className="account-sheet">
        <h2>About CITE</h2>
        <Rows
          rows={[
            { label: "Research and data", href: "/settings/research" },
            { label: "What’s new", href: "/settings/whats-new" },
            { label: "Founders", href: "/settings/founders" },
          ]}
        />
      </section>
      {account && (
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="truncate">{account.email ?? account.name}</span>
          <button
            className="mac-btn"
            onClick={async () => {
              await signOut();
              notify("Signed out");
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
