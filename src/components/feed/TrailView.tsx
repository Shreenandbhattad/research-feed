"use client";

import { usePilot } from "@/lib/client/depth";
import { QuestionLinks } from "../feed/QuestionLinks";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/client/auth";
import { libraryActions, useLibrary } from "@/lib/client/library";
import { requestFromLink } from "@/lib/client/studio";
import { taste } from "@/lib/client/taste";
import { discussPath } from "@/lib/discuss/format";
import { similarPath, trailPath } from "@/lib/feed/similar-path";
import { SOURCE_TYPE_LABELS, type FeedItem } from "@/lib/feed/types";
import { branches, type Trail } from "@/lib/reco/trails";
import { BookmarkIcon, BubbleIcon, PlayIcon } from "../icons";
import { useToast } from "../desktop/Toast";
import { ShareSheet } from "../social/ShareSheet";
import { ExpandableText } from "../ExpandableText";

function TrailPost({ item, path }: { item: FeedItem; path: string[] }) {
  const { status } = useAuth();
  const { saved } = useLibrary();
  const notify = useToast();
  const [sharing, setSharing] = useState(false);
  const [state, setState] = useState<"ready" | "busy" | "sent">("ready");
  const queue = async () => {
    setState("busy");
    const error = await requestFromLink(item.canonicalUrl, item.title).catch(() => "Could not reach Studio.");
    setState(error ? "ready" : "sent");
    notify(error ?? "Queued for your review in Studio.");
  };
  const focus = path.length === 0;
  const pilot = usePilot(item.id);
  return (
    <article className={focus ? "flex flex-col gap-3 p-4" : "mac-card relative flex flex-col gap-2 p-3"}>
      {!focus && <span aria-hidden className="absolute top-5 -left-[22px] h-0.5 w-5 bg-black" />}
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="mac-chip bg-mac-note">{SOURCE_TYPE_LABELS[item.sourceType]}</span>
        <span className="text-mute">{item.publisher || item.origin.label}</span>
      </div>
      <h2 className={focus ? "text-xl leading-tight font-bold" : "text-[16px] leading-tight font-bold"}>{item.title}</h2>
      {!focus && <p className="text-[13px] font-semibold text-[#304992]">{item.whyRecommended}</p>}
      {item.summary && <ExpandableText text={pilot?.start.answer ?? item.summary} lines={focus ? 3 : 2} tone="dark" />}
      {focus && pilot && <QuestionLinks pilot={pilot} />}
      <div className="flex flex-wrap items-center gap-2">
        {item.explainer && <Link className="mac-btn mac-btn-default" href={"/reels?start=" + encodeURIComponent(item.id)}><PlayIcon size={14} /> Watch</Link>}
        <a className="mac-btn" href={item.canonicalUrl} target="_blank" rel="noopener noreferrer" onClick={() => taste.signal("open", item)}>Read original</a>
        {!focus && <Link prefetch={false} className="mac-btn bg-mac-yellow" href={trailPath(item.id, path)}>Branch here ↗</Link>}
        {focus && item.explainer && <Link className="mac-btn" href={similarPath(item.id)}>Similar reels</Link>}
        {!item.explainer && status === "signed-in" && item.canonicalUrl.length <= 500 && (
          state === "sent" ? <Link className="mac-btn" href="/studio">Queued · Studio</Link> :
            <button className="mac-btn" disabled={state === "busy"} onClick={queue}>{state === "busy" ? "Sending…" : "Make a reel"}</button>
        )}
        {!item.explainer && status === "signed-out" && <Link className="mac-btn" href={"/login?next=" + encodeURIComponent(trailPath(item.id, path))}>Sign in to make a reel</Link>}
      </div>
      <div className="flex items-center gap-2">
        <button className="mac-icon-btn" aria-label="Save post" aria-pressed={!!saved[item.id]} onClick={() => libraryActions.toggleSave(item)}>
          <BookmarkIcon size={19} filled={!!saved[item.id]} />
        </button>
        <Link href={discussPath(item.id)} className="mac-icon-btn" aria-label="Discuss"><BubbleIcon size={19} /></Link>
        <button className="text-[13px] font-semibold underline" onClick={() => setSharing(true)}>Share post</button>
        {sharing && <ShareSheet item={item} notify={notify} onClose={() => setSharing(false)} />}
      </div>
    </article>
  );
}

export function TrailView({ root, history, trail }: {
  root: FeedItem; history: Pick<FeedItem, "id" | "title">[]; trail: Trail;
}) {
  const { hiddenSet } = useLibrary();
  const notify = useToast();
  const path = [...history.map((item) => item.id), root.id];
  const groups = branches.map((name) => ({ name, items: trail[name].filter((item) => !hiddenSet.has(item.id)) }))
    .filter(({ items }) => items.length);
  return (
    <div className="mx-auto max-w-[700px] pb-5">
      <nav aria-label="Trail history" className="flex items-center gap-2 overflow-x-auto border-b-2 border-black bg-plat p-2 text-[13px]">
        <Link href="/" className="underline">Feed</Link>
        {history.map((item, i) => <Link key={item.id} className="max-w-32 shrink-0 truncate underline" href={trailPath(item.id, path.slice(0, i))}>› {item.title}</Link>)}
        <button className="mac-btn ml-auto shrink-0" onClick={async () => {
          try { await navigator.clipboard.writeText(location.href); notify("Trail link copied."); }
          catch { notify("Copy the trail URL from your browser."); }
        }}>Copy trail</button>
      </nav>
      <TrailPost item={root} path={[]} />
      <div className="flex flex-wrap gap-2 border-y-2 border-black bg-plat p-3">
        {groups.map(({ name, items }) => <a className="mac-chip hover:bg-mac-yellow" key={name} href={"#" + name}>{name} · {items.length}</a>)}
        {!groups.length && <p>No close matches yet. Check back as new posts arrive.</p>}
      </div>
      <div className="mac-dither px-4">
        {groups.map(({ name, items }, i) => (
          <section key={name} id={name} className="relative ml-1 border-l-2 border-black pt-4 pl-5">
            <span aria-hidden className={"absolute top-5 -left-2 size-3.5 border-2 border-black " + ["bg-mac-green", "bg-mac-yellow", "bg-mac-orange"][i]} />
            <h3 className="mb-3 w-fit bg-white px-1 font-bold">{name}</h3>
            <div className="grid gap-3">{items.slice(0, 3).map((item) => <TrailPost key={item.id} item={item} path={path} />)}</div>
            {items.length > 3 && <details className="pt-3"><summary className="mb-3 w-fit cursor-pointer bg-white text-sm font-semibold underline">Show {items.length - 3} more</summary>
              <div className="grid gap-3">{items.slice(3).map((item) => <TrailPost key={item.id} item={item} path={path} />)}</div>
            </details>}
          </section>
        ))}
      </div>
    </div>
  );
}
