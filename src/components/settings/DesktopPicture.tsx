"use client";

import { SHUFFLE, SHUFFLE_MINUTES, useWallpaper, wallpaperActions, WALLPAPERS } from "@/lib/client/wallpaper";
import { Panel } from "./Panel";

export function DesktopPicture() {
  const { index } = useWallpaper();
  return (
    <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">
      <Panel title="Desktop picture">
        <ul className="grid grid-cols-3 gap-3">
          {WALLPAPERS.map((wallpaper, position) => (
            <li key={wallpaper.name}>
              <button
                type="button"
                onClick={() => wallpaperActions.set(position)}
                aria-pressed={index === position}
                className="flex w-full flex-col items-center gap-1.5"
              >
                <span
                  className={`block aspect-[4/3] w-full border-2 border-black ${
                    index === position ? "shadow-[3px_3px_0_#000] outline-2 outline-offset-2 outline-black" : ""
                  }`}
                  style={wallpaper.style}
                />
                <span
                  className={`px-1 text-[13px] font-semibold ${index === position ? "bg-black text-white" : ""}`}
                >
                  {wallpaper.name}
                </span>
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => wallpaperActions.shuffle()}
              aria-pressed={index === SHUFFLE}
              className="flex w-full flex-col items-center gap-1.5"
              title={`A new desktop picture every ${SHUFFLE_MINUTES} minutes`}
            >
              <span
                className={`grid aspect-[4/3] w-full grid-cols-2 grid-rows-2 border-2 border-black ${
                  index === SHUFFLE ? "shadow-[3px_3px_0_#000] outline-2 outline-offset-2 outline-black" : ""
                }`}
              >
                {WALLPAPERS.slice(0, 4).map((wallpaper) => (
                  <span key={wallpaper.name} className="block" style={wallpaper.style} />
                ))}
              </span>
              <span className={`px-1 text-[13px] font-semibold ${index === SHUFFLE ? "bg-black text-white" : ""}`}>
                Shuffle
              </span>
            </button>
          </li>
        </ul>
        <p className="mt-3 text-[13px] text-mute">Shuffle shows a new desktop picture every {SHUFFLE_MINUTES} minutes.</p>
      </Panel>
    </div>
  );
}
