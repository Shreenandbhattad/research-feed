"use client";

import Link from "next/link";
import { useWindowZoom, windowZoomStore } from "@/lib/client/view-prefs";

type Props = {
  title: string;
  closeHref?: string;
  children: React.ReactNode;
};

export function Window({ title, closeHref, children }: Props) {
  const zoomed = useWindowZoom();

  return (
    <section
      aria-label={title}
      className={`mac-win h-full w-full min-w-0 transition-[max-width] duration-300 ease-out ${zoomed ? "max-w-[1100px]" : title === "For You" ? "max-w-[640px] min-[1020px]:max-w-[988px]" : "max-w-[600px]"}`}
    >
      <div className="mac-tbar">
        {closeHref ? (
          <Link href={closeHref} className="mac-box block" aria-label="Close window" />
        ) : (
          <button type="button" className="mac-box" aria-label="Close window" disabled />
        )}
        <h1 className="mac-title">{title}</h1>
        <button
          type="button"
          className="mac-box mac-box-zoom ml-auto max-sm:hidden"
          aria-label={zoomed ? "Restore window size" : "Zoom window"}
          aria-pressed={zoomed}
          onClick={() => windowZoomStore.set(!zoomed)}
        />
      </div>
      <div className="mac-body">{children}</div>
    </section>
  );
}
