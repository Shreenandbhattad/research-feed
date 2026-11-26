"use client";

import { memo, useCallback, useEffect, useState } from "react";
import type { FeedItem } from "@/lib/feed/types";
import { ActionBar } from "./ActionBar";
import { Overlay } from "./Overlay";
import { GeneratedReel } from "./reel/GeneratedReel";
import { VideoStage } from "./VideoStage";

type Props = {
  item: FeedItem;
  active: boolean;
  preload: boolean;
  muted: boolean;
  captionsOn: boolean;
  landscape: boolean;
  onToggleMute: () => void;
  /** Absent when the phone is physically sideways (the layout already is). */
  onToggleLandscape?: () => void;
  onToggleCaptions: () => void;
  onAutoplayBlocked: () => void;
  onNotify: (message: string) => void;
};

const COLLAPSE_AFTER_MS = 5000;

/** One full-screen feed entry: video stage plus TikTok-style overlays. */
export const Slide = memo(function Slide({
  item,
  active,
  preload,
  muted,
  captionsOn,
  landscape,
  onToggleMute,
  onToggleLandscape,
  onToggleCaptions,
  onAutoplayBlocked,
  onNotify,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    setCollapsed(false);
  }

  useEffect(() => {
    if (!active || collapsed) return;
    const timer = setTimeout(() => setCollapsed(true), COLLAPSE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [active, collapsed]);

  const expand = useCallback(() => setCollapsed(false), []);

  if (!item.explainer && !item.reel) return null;
  const generated = !item.explainer;

  return (
    <>
      {item.explainer ? (
        <VideoStage
          explainer={item.explainer}
          title={item.title}
          paperUrl={item.community?.url ?? item.canonicalUrl}
          active={active}
          preload={preload}
          muted={muted}
          captionsOn={captionsOn}
          landscape={landscape}
          onToggleMute={onToggleMute}
          onToggleLandscape={onToggleLandscape}
          onAutoplayBlocked={onAutoplayBlocked}
        />
      ) : (
        item.reel && <GeneratedReel item={item} script={item.reel} active={active} muted={muted} />
      )}

      {/* Legibility gradient behind the overlays. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/45 to-transparent ${
          collapsed ? "h-[22%]" : landscape || generated ? "h-[40%]" : "h-[55%]"
        }`}
      />

      <div
        className={`safe-bottom pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end gap-3 px-3 ${
          landscape ? "pb-3" : "pb-5"
        }`}
      >
        <div className={`min-w-0 flex-1 ${landscape ? "max-w-[60%]" : ""}`}>
          <Overlay item={item} compact={landscape || generated} collapsed={collapsed} onExpand={expand} />
        </div>
        <div className="ml-auto shrink-0 pb-1">
          <ActionBar
            item={item}
            compact={landscape}
            captionsOn={captionsOn}
            onToggleCaptions={onToggleCaptions}
            onNotify={onNotify}
          />
        </div>
      </div>
    </>
  );
});
