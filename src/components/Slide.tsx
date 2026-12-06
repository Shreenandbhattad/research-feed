"use client";

import { memo, useCallback, useEffect, useState } from "react";
import type { FeedItem } from "@/lib/feed/types";
import { ActionBar } from "./ActionBar";
import { Overlay } from "./Overlay";
import { PaperPanel } from "./reel/PaperPanel";
import { SpeedControl } from "./SpeedControl";
import { VideoStage } from "./VideoStage";
import { ListenStage } from "./reel/ListenStage";
import { ModeToggle } from "./reel/ModeToggle";
import { ReadStage } from "./reel/ReadStage";
import { effectiveMode, modesFor, useReelMode } from "@/lib/client/reel-mode";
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
  const watched = useCallback(
    (seconds: number, fraction: number) => {
      if (fraction >= 0.85) taste.signal("complete", item);
      else if (seconds < 2.5) taste.signal("skip", item);
      else if (seconds >= 8) taste.signal("view", item);
    },
    [item],
  );

  const chosen = useReelMode();

  if (!item.explainer) return null;

  const explainer = item.explainer;
  const modes = modesFor(explainer);
  const mode = effectiveMode(chosen, explainer);
  const stage = (videoProps: Partial<React.ComponentProps<typeof VideoStage>> = {}) =>
    mode === "listen" && explainer.audio ? (
      <ListenStage src={explainer.audio} poster={explainer.poster} title={item.title} active={active} />
    ) : mode === "read" && explainer.article ? (
      <ReadStage src={explainer.article} active={active} />
    ) : (
      <VideoStage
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
            <div className="flex flex-col items-center gap-2">
              <div className="h-7">{active && mode === "watch" && <SpeedControl />}</div>
              {active && <ModeToggle mode={mode} modes={modes} />}
            </div>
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
            <ActionBar item={item} compact captionsOn={captionsOn} onToggleCaptions={onToggleCaptions} onNotify={onNotify} />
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

      {active && modes.length > 1 && (
        <div className={`pointer-events-none absolute right-3 z-30 ${mode === "watch" ? "top-[112px]" : "top-[72px]"}`}>
          <ModeToggle mode={mode} modes={modes} />
        </div>
      )}

      {mode !== "read" && (
        <>
          {/* Legibility gradient behind the overlays. */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/45 to-transparent ${
              collapsed ? "h-[22%]" : landscape ? "h-[40%]" : "h-[55%]"
            }`}
          />

          <div
            className={`safe-bottom pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end gap-3 px-3 ${
              landscape ? "pb-3" : "pb-5"
            }`}
          >
            <div className={`min-w-0 flex-1 ${landscape ? "max-w-[60%]" : ""}`}>
              <Overlay item={item} compact={landscape} collapsed={collapsed} onExpand={expand} />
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
      )}
    </>
  );
});
