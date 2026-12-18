"use client";

import Link from "next/link";
import { createLocalStore, useLocalStore } from "@/lib/client/local-store";
import { pilots, questionPath, steps } from "@/lib/pilot";
import { BookmarkIcon } from "../icons";

const questions = new Map(pilots.flatMap(p => steps(p).map(q => [questionPath(p, q), q.question] as const)));
const saved = createLocalStore<string[]>("cite-questions-v1", [], raw =>
  (raw || "").split("\n").filter(path => questions.has(path)), paths => paths.join("\n"));

export function SaveQuestion({ path }: { path: string }) {
  const selected = useLocalStore(saved).includes(path);
  return (
    <button type="button" className="mac-btn" aria-pressed={selected} onClick={() => {
      saved.update(paths => paths.includes(path) ? paths.filter(p => p !== path) : [path, ...paths]);
    }}>
      <BookmarkIcon size={15} filled={selected} /> {selected ? "Saved here" : "Save question"}
    </button>
  );
}

export function SavedQuestions() {
  const paths = useLocalStore(saved);
  if (!paths.length) return null;
  return (
    <details className="mac-card bg-mac-note px-3 text-sm">
      <summary className="cursor-pointer py-2 font-bold">Saved questions on this device · {paths.length}</summary>
      {paths.map(path => <Link key={path} href={path} className="block border-t border-black py-2 hover:underline">{questions.get(path)} →</Link>)}
    </details>
  );
}
