"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { levels, type Level } from "@/lib/depth";
import { useAuth } from "@/lib/client/auth";
import { useLibrary } from "@/lib/client/library";
import { MAX_PDF_BYTES, removeJob, requestFromLink, requestFromPdf, useVideoJobs, type VideoJob } from "@/lib/client/studio";
import type { FeedItem } from "@/lib/feed/types";
import { useToast } from "../desktop/Toast";
import { PlayIcon } from "../icons";
import { Review } from "./Review";
import { Panel } from "../settings/Panel";

type Mode = "link" | "pdf";

const STATUS: Record<VideoJob["status"], { label: string; tone: string }> = {
  queued: { label: "Waiting in line", tone: "bg-mac-note" },
  working: { label: "Making your reel", tone: "bg-mac-yellow" },
  done: { label: "Ready", tone: "bg-mac-green" },
  failed: { label: "Could not make it", tone: "bg-mac-red text-white" },
};

function reelHref(item: FeedItem): string {
  const params = new URLSearchParams({ start: item.id });
  return `/reels?${params.toString()}`;
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mac-dither flex min-h-full flex-col gap-6 bg-[#e9e9e9] p-3 sm:p-5">{children}</div>;
}

function MakeReel({ userId, onSent }: { userId: string; onSent: () => void }) {
  const [mode, setMode] = useState<Mode>("link");
  const [link, setLink] = useState("");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const notify = useToast();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const problem =
      mode === "link"
        ? await requestFromLink(link, title)
        : file
          ? await requestFromPdf(userId, file, title)
          : "Choose a PDF first.";
    setBusy(false);
    if (problem) {
      setError(problem);
      return;
    }
    setLink("");
    setTitle("");
    setFile(null);
    if (picker.current) picker.current.value = "";
    notify("Sent. Your reel will appear below when it is ready.");
    onSent();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <div role="tablist" aria-label="Source" className="flex gap-1">
        {(["link", "pdf"] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            onClick={() => {
              setMode(key);
              setError(null);
            }}
            className="mac-tab"
          >
            {key === "link" ? "Paste a link" : "Upload a PDF"}
          </button>
        ))}
      </div>

      {mode === "link" ? (
        <label className="flex flex-col gap-1">
          <span className="text-[14px] font-bold">Paper or article link, arXiv id or DOI</span>
          <input
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="https://arxiv.org/abs/1706.03762"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="mac-input"
          />
        </label>
      ) : (
        <label className="flex flex-col gap-1">
          <span className="text-[14px] font-bold">PDF of the paper, up to 20 MB</span>
          <input
            ref={picker}
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => {
              const chosen = event.target.files?.[0] ?? null;
              setFile(chosen);
              setError(chosen && chosen.size > MAX_PDF_BYTES ? "That PDF is over 20 MB." : null);
            }}
            className="text-[13px]"
          />
        </label>
      )}

      <label className="flex flex-col gap-1">
        <span className="text-[14px] font-bold">
          Title <span className="font-sans text-[13px] font-normal text-mute">(optional)</span>
        </span>
        <input value={title} maxLength={300} onChange={(event) => setTitle(event.target.value)} className="mac-input" />
      </label>

      <p role="alert" aria-live="polite" className="min-h-[18px] text-[13px] font-semibold text-mac-red">
        {error}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="mac-btn mac-btn-default">
          {busy ? "Sending..." : "Make my reel"}
        </button>
        <p className="text-[13px] text-mute">Up to 3 requests a day. You can leave Studio while your reel renders.</p>
      </div>
      <p className="text-[13px] text-mute">
        Use a source you can share. Link drafts wait for your review before they join Reels. PDF reels stay out of the feed. Anyone with the media link can view a rendered draft.
      </p>
    </form>
  );
}

function JobCard({ job, onRemoved }: { job: VideoJob; onRemoved: () => void }) {
  const notify = useToast();
  const [level, setLevel] = useState<Level>("standard");
  const cut = job.editions?.[level];
  const status = STATUS[job.status];
  const name = job.title ?? job.sourceUrl ?? "Uploaded PDF";
  const date = job.createdAt ? new Date(job.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "";

  const remove = async () => {
    if (!window.confirm("Remove this reel?")) return;
    const problem = await removeJob(job);
    if (problem) notify(problem);
    else onRemoved();
  };

  return (
    <li className="mac-card flex flex-col gap-2 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`mac-chip font-bold ${status.tone}`}>{status.label}</span>
        <span className="text-[13px] text-mute">{date}</span>
        {job.status !== "working" && (
          <button type="button" onClick={remove} className="ml-auto text-[13px] font-semibold underline">
            Remove
          </button>
        )}
      </div>
      <p className="line-clamp-2 text-[14px] leading-snug font-semibold">{name}</p>
      {cut && <div className="flex flex-wrap gap-1">{levels.map(v =>
        <button key={v} type="button" className="mac-tab capitalize" aria-pressed={level === v}
          onClick={() => setLevel(v)}>{v} · {Math.round(job.editions![v].seconds)}s</button>
      )}</div>}
      {job.status === "done" && job.videoUrl && (
        <video
          controls
          playsInline
          preload="none"
          poster={cut?.poster ?? job.posterUrl ?? undefined}
          src={cut?.src ?? job.videoUrl}
          crossOrigin="anonymous"
          className={`mx-auto w-full border-2 border-black bg-black ${job.vertical ? "aspect-[9/16] max-w-[320px]" : "aspect-video max-w-[420px]"}`}
        >
          {job.captionsUrl && <track kind="captions" src={job.captionsUrl} srcLang="en" label="English" default />}
        </video>
      )}
      {cut && <details className="text-sm">
        <summary className="cursor-pointer font-bold">Review {level} narration and questions</summary>
        <p className="my-2">{cut.lines.join(" ")}</p>
        {[cut.call,...cut.branches].map((q,i) => <div key={i} className="border-t py-2">
          <strong>{q.question}</strong>
          {i === 0 && <p>{cut.call.choices.map((choice,n) => (n === cut.call.correct ? "✓ " : "") + choice).join(" / ")}</p>}
          <p>{q.answer}</p>
          <blockquote className="bg-mac-note p-2">Beat {q.ref + 1} · {job.plan?.beats[q.ref]?.evidence ?? cut.lines[q.ref]}</blockquote>
        </div>)}
      </details>}
      {job.status === "done" && (
        <p className="text-[13px] text-mute">{job.isPublic ? "Shared in the Reels feed" : job.plan ? "Draft · awaiting your review" : "Unlisted"}</p>
      )}
      {job.status === "done" && job.kind === "link" && !job.isPublic && job.plan && (
        <Review key={job.revision} job={job} plan={job.plan} refresh={onRemoved} />
      )}
      {job.error && <p className="text-[13px] text-mute">{job.error}</p>}
      {(job.status === "queued" || job.status === "working") && (
        <div className="mac-progress w-full max-w-[260px]" aria-label="In progress" />
      )}
    </li>
  );
}

function SavedReels() {
  const { saved } = useLibrary();
  const reels = Object.values(saved).filter((item) => item.explainer);
  if (reels.length === 0) {
    return <p className="text-[13px] text-mute">Reels you save show up here. Tap the bookmark on any reel.</p>;
  }
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {reels.map((item) => (
        <li key={item.id} className="relative aspect-[9/16] border-2 border-black bg-black shadow-[2px_2px_0_#000]">
          <Link href={reelHref(item)} className="relative block size-full overflow-hidden" title={item.title}>
            {item.explainer?.poster && <Image src={item.explainer.poster} alt="" fill sizes="160px" className="object-cover" />}
            <span className="absolute top-1.5 left-1.5 grid size-5 place-items-center border border-black bg-white">
              <PlayIcon size={11} />
            </span>
            <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-black/70 px-1.5 py-1 text-[13px] leading-tight font-semibold text-white">
              {item.title}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function StudioView() {
  const { status, account } = useAuth();
  const { jobs, loading, refresh } = useVideoJobs();

  if (status === "loading") {
    return (
      <Shell>
        <Panel title="Studio">
          <div className="mac-progress w-full" />
        </Panel>
      </Shell>
    );
  }

  return (
    <Shell>
      <Panel title="Make a reel">
        {status === "signed-in" && account ? (
          <MakeReel userId={account.id} onSent={refresh} />
        ) : status === "disabled" ? (
          <p className="text-[14px]">Accounts are not switched on for this site yet.</p>
        ) : (
          <div className="flex flex-col items-start gap-3">
            <p className="text-[14px]">Turn a research paper or article into a vertical reel. Paste a link or upload a PDF, and it appears here when it is ready.</p>
            <Link href="/login?next=/studio" className="mac-btn mac-btn-default">
              Sign in to start
            </Link>
          </div>
        )}
      </Panel>

      {status === "signed-in" && (
        <Panel title="Your reels">
          {loading ? (
            <div className="mac-progress w-full" />
          ) : jobs.length === 0 ? (
            <p className="text-[13px] text-mute">Nothing yet. Your first reel will show up here.</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} onRemoved={refresh} />
              ))}
            </ul>
          )}
        </Panel>
      )}

      <Panel title="Saved reels">
        <SavedReels />
      </Panel>
    </Shell>
  );
}
