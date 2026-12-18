"use client";

import { useEffect, useRef, useState } from "react";
import { libraryActions } from "@/lib/client/library";
import { taste } from "@/lib/client/taste";
import { topicLabel } from "@/lib/feed/topics";
import type { FeedItem } from "@/lib/feed/types";

export function FeedbackMenu({ item, notify }: { item: FeedItem; notify: (message: string) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const topic = item.topics[0] ?? null;
  const author = item.authors[0]?.name ?? null;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const act = (run: () => void, message: string) => {
    run();
    setOpen(false);
    notify(message);
  };

  const row = "block w-full px-3 py-2 text-left text-[13px] font-semibold hover:bg-black hover:text-white";

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="mac-icon-btn font-bold"
        aria-label="Tune what you see"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        ⋯
      </button>
      {open && (
        <div role="menu" className="sheet-panel absolute top-9 right-0 z-30 w-56 border-2 border-black bg-white shadow-[3px_3px_0_#000]">
          {item.whyRecommended && <p className="border-b border-black/10 px-3 py-2 text-xs text-mute">{item.whyRecommended}</p>}
          <button role="menuitem" type="button" className={row} onClick={() => act(() => taste.signal("more", item), "You will see more like this")}>
            More like this
          </button>
          <button
            role="menuitem"
            type="button"
            className={row}
            onClick={() =>
              act(() => {
                taste.signal("less", item);
                libraryActions.hide(item.id);
              }, "You will see less like this")
            }
          >
            Less like this
          </button>
          <button role="menuitem" type="button" className={row} onClick={() => act(() => {
            libraryActions.hide(item.id);
            taste.signal("hide", item);
          }, "Post hidden. Bring it back from Settings.")}>
            Hide this post
          </button>
          {topic && (
            <button role="menuitem" type="button" className={row} onClick={() => act(() => taste.muteTopic(topic), `Muted ${topicLabel(topic)}. Undo in Settings.`)}>
              Mute {topicLabel(topic)}
            </button>
          )}
          {author && (
            <button role="menuitem" type="button" className={`${row} border-t-2 border-dotted border-black`} onClick={() => act(() => taste.followAuthor(author), `Following ${author}`)}>
              Follow {author}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
