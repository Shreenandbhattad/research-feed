"use client";

import Image from "next/image";
import { DepthControl } from "./DepthControl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { wallpaperActions } from "@/lib/client/wallpaper";

type MenuKey = "app" | "view";

type MenuEntry = { label: string; run: () => void } | "separator";

const clockFormat = new Intl.DateTimeFormat("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" });

function subscribeClock(onChange: () => void) {
  const timer = setInterval(onChange, 15_000);
  return () => clearInterval(timer);
}

function useClock() {
  return useSyncExternalStore(subscribeClock, () => clockFormat.format(new Date()), () => "");
}

export function MenuBar() {
  const router = useRouter();
  const clock = useClock();
  const [open, setOpen] = useState<MenuKey | null>(null);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!barRef.current?.contains(event.target as Node)) setOpen(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = (href: string) => () => router.push(href);

  const menus: Record<MenuKey, MenuEntry[]> = {
    app: [
      { label: "About Citetheory", run: go("/settings") },
      "separator",
      { label: "Next desktop picture", run: wallpaperActions.next },
    ],
    view: [
      { label: "For You", run: go("/") },
      { label: "Reels", run: go("/reels") },
      { label: "Search", run: go("/search") },
      { label: "Saved", run: go("/saved") },
      "separator",
      { label: "Settings", run: go("/settings") },
    ],
  };

  const button = (key: MenuKey, content: React.ReactNode, label: string, className = "") => (
    <div className={`relative flex ${className}`}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open === key}
        aria-label={label}
        onClick={() => setOpen((current) => (current === key ? null : key))}
        className={`flex items-center px-2.5 ${open === key ? "bg-black text-white" : "hover:bg-black hover:text-white"}`}
      >
        {content}
      </button>
      {open === key && (
        <div role="menu" className="mac-menu top-full left-0">
          {menus[key].map((entry, index) =>
            entry === "separator" ? (
              <hr key={`separator-${index}`} />
            ) : (
              <button
                key={entry.label}
                type="button"
                role="menuitem"
                className="mac-menu-item"
                onClick={() => {
                  setOpen(null);
                  entry.run();
                }}
              >
                {entry.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );

  return (
    <header
      ref={barRef}
      className="fixed inset-x-0 top-0 z-50 flex h-[26px] items-stretch border-b-2 border-black bg-white px-1 text-[15px] font-semibold shadow-[0_2px_0_rgb(0_0_0/0.25)]"
    >
      {button("app", <Image width={22} height={22} src="/brand/citetheory-mark.png" alt="" priority />, "Citetheory menu")}
      <span className="flex items-center pr-2 font-bold tracking-tight">Citetheory</span>
      {button("view", "View", "View menu", "max-sm:hidden")}
      <span className="flex-1" />
      <span className="mr-1 text-xs max-[475px]:hidden">Difficulty</span>
      <DepthControl />
      <span className="flex items-center px-2 text-[13px] tabular-nums max-[420px]:hidden">{clock}</span>
    </header>
  );
}
