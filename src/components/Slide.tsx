"use client";

import { useDepth } from "@/lib/client/depth";
import { videoFor } from "@/lib/editions";
import { memo, useCallback, useEffect, useState } from "react";
import type { FeedItem } from "@/lib/feed/types";
import { ActionBar } from "./ActionBar";
import { Overlay } from "./Overlay";
import { PaperPanel } from "./reel/PaperPanel";
import { SpeedControl } from "./SpeedControl";
import { VideoStage } from "./VideoStage";
import { taste } from "@/lib/client/taste";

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
  const [collapsed, setCollapsed] = useState(true);
  const [held, setHeld] = useState(false);
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    setCollapsed(true);
    setHeld(false);
  }

  useEffect(() => {
    if (!active || collapsed || held) return;
    const timer = setTimeout(() => setCollapsed(true), COLLAPSE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [active, collapsed, held]);

  const expand = useCallback(() => setCollapsed(false), []);
  const watched = useCallback(
    (seconds: number, fraction: number) => {
      if (fraction >= 0.85) taste.signal("complete", item);
      else if (seconds < 2.5) taste.signal("skip", item);
      else if (seconds >= 8) taste.signal("view", item);
    },
    [item],
  );

  const { level, ready } = useDepth();
  const explainer = videoFor(item, level);
  if (!explainer || !item.explainer) return null;
  // Keep the browser preload scanner from fetching the wrong edition before hydration.
  if (!ready && (item.editions || item.explainer.src === "/premade/spin.mp4")) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black bg-contain bg-center bg-no-repeat"
        style={item.editions ? undefined : { backgroundImage: "url(/premade/spin.jpg)" }}
      />
    );
  }
  const stage = (videoProps: Partial<React.ComponentProps<typeof VideoStage>> = {}) => (
    <VideoStage
      key={explainer.src}
      explainer={explainer}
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
      onWatched={watched}
      {...videoProps}
    />
  );

  if (landscape && item.explainer.vertical) {
    return (
      <div className="absolute inset-0 flex justify-center bg-black">
        <div className="relative aspect-[9/16] h-full max-w-[52%] flex-none">{stage({ showSpeed: false })}</div>
        <div className="relative z-20 flex w-[clamp(320px,40%,520px)] min-w-0 flex-none border-l-2 border-black bg-plat">
          <div className="flex flex-none flex-col items-center justify-between border-r-2 border-black/15 px-2 pt-[72px] pb-4">
            <div className="h-7">{active && <SpeedControl />}</div>
            <ActionBar
              item={item}
              onLight
              compact
              captionsOn={captionsOn}
              onToggleCaptions={onToggleCaptions}
              onNotify={onNotify}
            />
          </div>
          <div className="min-w-0 flex-1">
            <PaperPanel item={item} underControls={false} />
          </div>
        </div>
      </div>
    );
  }

  if (landscape) {
    return (
      <div className="absolute inset-0 flex">
        <div className="relative min-w-0 flex-1">
          {stage()}
          <div className="safe-bottom pointer-events-none absolute right-3 bottom-3 z-20">
            <ActionBar
              item={item}
              compact
              captionsOn={captionsOn}
              onToggleCaptions={onToggleCaptions}
              onNotify={onNotify}
            />
          </div>
        </div>
        <div className="relative z-20 w-[clamp(240px,36%,420px)] flex-none">
          <PaperPanel item={item} />
        </div>
      </div>
    );
  }

  return (
    <>
      {stage()}
      {/* Legibility gradient behind the overlays. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/45 to-transparent ${
          collapsed ? "hidden" : landscape ? "h-[40%]" : "h-[55%]"
        }`}
      />

      <div
        className={`safe-bottom pointer-events-none absolute inset-x-0 bottom-7 z-20 flex items-end gap-3 px-3 ${
          landscape ? "pb-3" : "pb-5"
        }`}
      >
        <div className={`min-w-0 flex-1 ${landscape ? "max-w-[60%]" : ""}`}>
          <Overlay item={item} compact={landscape} collapsed={collapsed} onExpand={expand} onHold={setHeld} />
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
