"use client";

import { useState } from "react";
import { reviewReel, type ReviewPlan, type VideoJob } from "@/lib/client/studio";
import { useToast } from "../desktop/Toast";

export function Review({ job, plan, refresh }: { job: VideoJob; plan: ReviewPlan; refresh: () => void }) {
  const notify = useToast();
  const [lines, setLines] = useState(() => plan.beats.map((beat) => beat.say));
  const [headings, setHeadings] = useState(() => plan.beats.map((beat) => beat.visual.heading));
  const [photos, setPhotos] = useState(() => plan.beats.map((beat) => beat.visual.photo ?? ""));
  const [tags, setTags] = useState(() => plan.beats.map((beat) => beat.visual.focus ?? ""));
  const [summary, setSummary] = useState(plan.summary);
  const [details, setDetails] = useState(plan.details);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const changed = summary !== plan.summary || details !== plan.details || plan.beats.some((beat, i) =>
    headings[i] !== beat.visual.heading || lines[i] !== beat.say ||
    photos[i] !== (beat.visual.photo ?? "") || tags[i] !== (beat.visual.focus ?? ""));
  const words = lines.join(" ").trim().split(/\s+/).length;
  const invalid = words < 110 || words > 175 || !headings[0]?.trim().endsWith("?") ||
    lines.some((line) => !line.trim() || line.trim().split(/\s+/).length > 42) ||
    headings.some((heading) => !heading.trim()) || !summary.trim() || !details.trim() ||
    (plan.article && (photos.some((q) => !/^[\w][\w .'-]{0,55}$/.test(q)) || tags.some((tag) => !tag.trim())));
  const submit = async () => {
    setBusy(true);
    const error = await reviewReel(job, changed ? { lines, headings, photos, tags, summary, details } : null).catch(() => "Could not reach Studio.");
    setProblem(error);
    if (error) { setBusy(false); return; }
    notify(changed ? "Rebuilding your draft." : "Published to Reels.");
    refresh();
  };
  return (
    <details className="border-t-2 border-black pt-2 text-[13px]">
      <summary className="cursor-pointer font-bold">Review and edit draft</summary>
      <div className="mt-3 flex flex-col gap-3">
        <a className="font-semibold underline" target="_blank" rel="noopener noreferrer" href={job.sourceUrl ?? undefined}>Compare with original ↗</a>
        <label>Feed summary<textarea className="mac-input w-full" rows={4} value={summary} maxLength={1000} onChange={(e) => setSummary(e.target.value)} /></label>
        <label>Full explanation<textarea className="mac-input w-full" rows={8} value={details} maxLength={4000} onChange={(e) => setDetails(e.target.value)} /></label>
        {!!plan.images?.length && <div className="flex flex-col gap-1">
          <b>Check the photos and credits</b>
          {plan.images.map((image, i) => <a key={i} className="underline" target="_blank" rel="noopener noreferrer" href={image.source}>{image.caption} ↗</a>)}
        </div>}
        <p>{words} spoken words · Aim for 110–175 overall and up to 42 per scene. Start with a question.</p>
        {plan.beats.map((beat, i) => (
          <div key={i}>
            <label className="font-semibold">{i === 0 ? "Opening question" : "Heading " + (i + 1)}
              <input className="mac-input w-full" value={headings[i]} maxLength={48}
                onChange={(e) => setHeadings(headings.map((s, n) => n === i ? e.target.value : s))} />
            </label>
            {plan.article && <>
              <label>On-screen highlight
                <input className="mac-input w-full" value={tags[i]} maxLength={24}
                  onChange={(e) => setTags(tags.map((s, n) => n === i ? e.target.value : s))} />
              </label>
              <label>Photo search · short English subject
                <input className="mac-input w-full" value={photos[i]} maxLength={56}
                  onChange={(e) => setPhotos(photos.map((s, n) => n === i ? e.target.value : s))} />
              </label>
            </>}
            <label>Narration
              <textarea rows={4} className="mac-input w-full font-normal" value={lines[i]} maxLength={500}
                onChange={(e) => setLines(lines.map((s, n) => n === i ? e.target.value : s))} />
            </label>
            {beat.evidence && <blockquote className="mt-1 border-l-2 border-black bg-mac-note p-2 break-words">
              <b>Source passage</b> · {beat.evidence}
            </blockquote>}
          </div>
        ))}
        {changed ? (
          <p>{Math.max(0, 3 - job.revision)} rebuilds left. Review the new video before publishing.
            {invalid && " Check the question mark, required fields and word limits."}</p>
        ) : (
          <label className="flex items-start gap-2"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            I watched the reel and checked the narration, visuals, results and limitations against the original.
          </label>
        )}
        {problem && <p role="alert" className="text-mac-red">{problem}</p>}
        <button type="button" className="mac-btn mac-btn-default" disabled={busy || (changed ? invalid || job.revision >= 3 : !confirmed)} onClick={submit}>
          {busy ? "Saving…" : changed ? "Rebuild with edits" : "Approve and publish"}
        </button>
      </div>
    </details>
  );
}
