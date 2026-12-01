"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { createLocalStore, useLocalStore } from "./local-store";

export type Wallpaper = {
  name: string;
  swatch: string;
  style: CSSProperties;
};

const uri = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const checker = (base: string, dot: string) =>
  uri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" shape-rendering="crispEdges"><rect width="4" height="4" fill="${base}"/><rect width="2" height="2" fill="${dot}"/><rect x="2" y="2" width="2" height="2" fill="${dot}"/></svg>`,
  );

const clouds = uri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="280" shape-rendering="crispEdges"><g fill="#fff"><rect x="60" y="50" width="96" height="16"/><rect x="40" y="66" width="140" height="16"/><rect x="56" y="82" width="116" height="16"/><rect x="84" y="34" width="48" height="16"/><rect x="300" y="170" width="120" height="16"/><rect x="276" y="186" width="168" height="16"/><rect x="292" y="202" width="136" height="16"/><rect x="324" y="154" width="56" height="16"/></g><g fill="#cfe6fb"><rect x="56" y="98" width="116" height="8"/><rect x="292" y="218" width="136" height="8"/></g></svg>`,
);

const rainbow = uri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="none"><g transform="skewY(-18) translate(0,420)"><rect y="0" width="1600" height="80" fill="#3cc45a"/><rect y="80" width="1600" height="80" fill="#ffd12a"/><rect y="160" width="1600" height="80" fill="#ff8a1f"/><rect y="240" width="1600" height="80" fill="#ff3b30"/><rect y="320" width="1600" height="80" fill="#9b6bff"/><rect y="400" width="1600" height="80" fill="#2ec8e6"/></g></svg>`,
);

export const WALLPAPERS: Wallpaper[] = [
  {
    name: "Bondi Blue",
    swatch: "#2aa5c7",
    style: {
      backgroundColor: "#2aa5c7",
      backgroundImage:
        "radial-gradient(circle at 80% 24%,rgba(255,255,255,.6) 0 2.5%,rgba(255,255,255,.2) 2.5% 16%,transparent 16.4%),radial-gradient(circle at 18% 88%,rgba(255,255,255,.22) 0 26%,transparent 26.4%),repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 2px,transparent 2px 4px),linear-gradient(160deg,#6fe0f5,#2aa5c7 48%,#0a6f8f)",
    },
  },
  {
    name: "Rainbow",
    swatch: "#ff8a1f",
    style: {
      backgroundColor: "#f4ead2",
      backgroundImage: `${rainbow},${checker("#f4ead2", "#ebe0c4")}`,
      backgroundSize: "100% 100%,4px 4px",
      backgroundRepeat: "no-repeat,repeat",
    },
  },
  {
    name: "System Teal",
    swatch: "#008080",
    style: { backgroundColor: "#008080", backgroundImage: checker("#008080", "#007070"), backgroundSize: "4px 4px" },
  },
  {
    name: "Clouds",
    swatch: "#4a90e2",
    style: {
      backgroundColor: "#4a90e2",
      backgroundImage: `${clouds},linear-gradient(180deg,#2f74d0,#7db6f2 70%,#bfe0fb)`,
      backgroundSize: "480px 280px,100% 100%",
      backgroundRepeat: "repeat,no-repeat",
    },
  },
  {
    name: "Bubblegum",
    swatch: "#ff5fa2",
    style: { backgroundColor: "#ff5fa2", backgroundImage: checker("#ff7ab3", "#ff5fa2"), backgroundSize: "4px 4px" },
  },
  {
    name: "Blueprint",
    swatch: "#1f4e8c",
    style: {
      backgroundColor: "#1f4e8c",
      backgroundImage:
        "linear-gradient(rgba(255,255,255,.22) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.22) 1px,transparent 1px),linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(160deg,#2a63a8,#173d70)",
      backgroundSize: "120px 120px,120px 120px,24px 24px,24px 24px,100% 100%",
    },
  },
  {
    name: "Graph Paper",
    swatch: "#f3efe4",
    style: {
      backgroundColor: "#f3efe4",
      backgroundImage:
        "linear-gradient(rgba(64,110,160,.28) 1px,transparent 1px),linear-gradient(90deg,rgba(64,110,160,.28) 1px,transparent 1px),linear-gradient(rgba(64,110,160,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(64,110,160,.12) 1px,transparent 1px)",
      backgroundSize: "100px 100px,100px 100px,20px 20px,20px 20px",
    },
  },
  {
    name: "Dusk",
    swatch: "#7a5cc8",
    style: {
      backgroundColor: "#2b2350",
      backgroundImage:
        "radial-gradient(circle at 72% 30%,rgba(255,214,150,.55) 0 5%,rgba(255,214,150,.12) 5% 22%,transparent 22.5%),linear-gradient(180deg,#2b2350 0%,#7a5cc8 55%,#f29e8e 100%)",
    },
  },
];

export const SHUFFLE = -1;
export const SHUFFLE_MINUTES = 10;
const SHUFFLE_MS = SHUFFLE_MINUTES * 60_000;

const parseIndex = (raw: string | null) => {
  const index = Number(raw);
  if (index === SHUFFLE) return SHUFFLE;
  return Number.isInteger(index) && index >= 0 && index < WALLPAPERS.length ? index : 0;
};

const store = createLocalStore<number>("rf-wallpaper", 0, parseIndex, String);

function slot(): number {
  return Math.floor(Date.now() / SHUFFLE_MS);
}

function subscribeSlot(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const schedule = () => {
    timer = setTimeout(() => {
      onChange();
      schedule();
    }, SHUFFLE_MS - (Date.now() % SHUFFLE_MS) + 50);
  };
  schedule();
  return () => clearTimeout(timer);
}

export function shuffled(at: number): number {
  return ((at * 7) % WALLPAPERS.length + WALLPAPERS.length) % WALLPAPERS.length;
}

export function useWallpaper(): { index: number; wallpaper: Wallpaper } {
  const index = useLocalStore(store);
  const current = useSyncExternalStore(subscribeSlot, slot, () => 0);
  const shown = index === SHUFFLE ? shuffled(current) : index;
  return { index, wallpaper: WALLPAPERS[shown] ?? WALLPAPERS[0]! };
}

export const wallpaperActions = {
  set: (index: number) => store.set(parseIndex(String(index))),
  shuffle: () => store.set(SHUFFLE),
  next: () => store.update((index) => (index === SHUFFLE ? 0 : (index + 1) % WALLPAPERS.length)),
};
