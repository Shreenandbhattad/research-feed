"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Kind } from "@/lib/discuss/kinds";
import { CloseIcon, PenIcon } from "../icons";
import { Composer } from "./Composer";

type Props = {
  signedIn: boolean;
  signInHref: string;
  onSubmit: (body: string, kind: Kind) => Promise<string | null>;
};

const buttonClass =
  "fixed right-4 bottom-[calc(98px+env(safe-area-inset-bottom))] z-[60] flex items-center gap-2 rounded-full border-2 border-black bg-mac-yellow px-4 py-3 font-pixel text-[15px] font-bold text-black shadow-[3px_3px_0_#000] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none sm:right-8";

export function WriteButton({ signedIn, signInHref, onSubmit }: Props) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <>
      {signedIn ? (
        <button type="button" onClick={() => setOpen(true)} className={buttonClass} aria-label="Write a comment" aria-expanded={open}>
          <PenIcon size={20} />
          <span className="max-sm:sr-only">Write</span>
        </button>
      ) : (
        <Link href={signInHref} className={buttonClass} aria-label="Sign in to comment">
          <PenIcon size={20} />
          <span className="max-sm:sr-only">Sign in to write</span>
        </Link>
      )}
      {open && (
        <div className="sheet-backdrop fixed inset-0 z-[80] flex items-end justify-center bg-black/45 p-2 sm:items-center" onClick={() => setOpen(false)} role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Write a comment"
            onClick={(event) => event.stopPropagation()}
            className="sheet-panel mac-card flex max-h-[88dvh] w-full max-w-lg flex-col text-black"
          >
            <div className="mac-tbar !mx-0 flex items-center">
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="ml-1 grid size-5 place-items-center border-2 border-black bg-white">
                <CloseIcon size={12} />
              </button>
              <h2 className="mac-title">New comment</h2>
            </div>
            <div className="overflow-y-auto p-4">
              <Composer
                autoFocus
                onSubmit={async (body, kind) => {
                  const problem = await onSubmit(body, kind);
                  if (!problem) setOpen(false);
                  return problem;
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>,
    document.body,
  );
}
