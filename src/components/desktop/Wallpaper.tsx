"use client";

import { useWallpaper } from "@/lib/client/wallpaper";

export function Wallpaper() {
  const { wallpaper } = useWallpaper();
  return <div aria-hidden="true" className="mac-wall" style={wallpaper.style} />;
}
