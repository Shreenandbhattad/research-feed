"use client";

import Link from "next/link";
import { createLocalStore, useLocalStore } from "@/lib/client/local-store";
import { pilots, questionPath, steps } from "@/lib/pilot";
import { BookmarkIcon } from "../icons";

const questions = new Map(pilots.flatMap(p => steps(p).map(q => [questionPath(p, q), q.question] as const)));
const saved = createLocalStore<string[]>("cite-questions-v1", [], raw =>
  (raw || "").split("\n").slice(0,500).flatMap(line => {
    const [path,title] = line.split("\t");
    if (!path) return [];
    if (title && /^\/q\/studio-[\w-]{1,80}\/[a-z0-9]{1,16}$/.test(path)) questions.set(path,title.slice(0,300));
    return questions.has(path) ? [path] : [];
  }), paths => paths.map(path => path + "\t" + questions.get(path)).join("\n"));

export function SaveQuestion({ path, title }: { path: string; title: string }) {
  const selected = useLocalStore(saved).includes(path);
  return (
    <button type="button" className="mac-btn" aria-pressed={selected} onClick={() => {
      questions.set(path, title);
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
