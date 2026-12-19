"use client";

import { parseEditions, type Editions } from "../editions";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./auth";
import { normalizeLink } from "../studio/link";
import { getSupabase } from "./supabase";

export type JobStatus = "queued" | "working" | "done" | "failed";

export type ReviewPlan = {
  article?: boolean;
  images?: { caption: string; source: string }[];
  summary: string;
  details: string;
  beats: { say: string; evidence?: string; visual: { heading: string; photo?: string; focus?: string }; kind: "toy" | "paper" }[];
};

export type VideoJob = {
  editions?: Editions;
  vertical: boolean;
  revision: number;
  plan: ReviewPlan | null;
  id: string;
  kind: "link" | "pdf";
  sourceUrl: string | null;
  title: string | null;
  status: JobStatus;
  error: string | null;
  videoUrl: string | null;
  posterUrl: string | null;
  captionsUrl: string | null;
  isPublic: boolean;
  createdAt: string;
};

export const MAX_PDF_BYTES = 20 * 1024 * 1024;
const POLL_MS = 15_000;
const NOT_SET_UP = "Accounts are not set up on this site yet.";

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function toJob(row: Record<string, unknown>): VideoJob | null {
  if (typeof row.id !== "string") return null;
  const status = row.status;
  if (status !== "queued" && status !== "working" && status !== "done" && status !== "failed") return null;
  return {
    id: row.id,
    editions: parseEditions((row.paper as { editions?: unknown } | null)?.editions, text(row.video_url)),
    vertical: (row.paper as { vertical?: boolean } | null)?.vertical === true,
    revision: Number(row.revision ?? 0),
    plan: (row.review as { plan?: ReviewPlan } | null)?.plan ?? null,
    kind: row.kind === "pdf" ? "pdf" : "link",
    sourceUrl: text(row.source_url),
    title: text(row.title),
    status,
    error: text(row.error),
    videoUrl: text(row.video_url),
    posterUrl: text(row.poster_url),
    captionsUrl: (row.paper as { openCaptions?: boolean } | null)?.openCaptions ? null : text(row.captions_url),
    isPublic: row.is_public === true,
    createdAt: String(row.created_at ?? ""),
  };
}

async function wake(supabase: NonNullable<Awaited<ReturnType<typeof getSupabase>>>): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return;
  await fetch("/api/studio/wake", { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
}

function problem(message: string): string {
  if (/3 reels a day|already being made/.test(message)) return message.replace(/^.*?(You can|Two of)/, "$1");
  if (/row-level security|42501/i.test(message)) return "Sign in to make a reel.";
  return "Could not send that. Try again.";
}

export async function requestFromLink(link: string, title: string): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  if (link.trim().length > 500) return "Use a link under 500 characters or upload the PDF.";
  const sourceUrl = normalizeLink(link);
  if (!sourceUrl) return "Paste a paper or article link, an arXiv id or a DOI.";
  const { error } = await supabase
    .from("video_jobs")
    .insert({ kind: "link", source_url: sourceUrl, title: title.trim().slice(0, 300) || null });
  if (error) return problem(error.message);
  void wake(supabase);
  return null;
}

export async function requestFromPdf(userId: string, file: File, title: string): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return "Choose a PDF file.";
  if (file.size > MAX_PDF_BYTES) return "That PDF is over 20 MB.";
  if (!(await file.slice(0, 1024).text()).includes("%PDF-")) return "That file doesn’t appear to be a PDF.";
  const path = `${userId}/${crypto.randomUUID()}.pdf`;
  const upload = await supabase.storage.from("paper-uploads").upload(path, file, { contentType: "application/pdf", upsert: false });
  if (upload.error) return "Could not upload that PDF. Try again.";
  const fallback = file.name.replace(/\.pdf$/i, "").slice(0, 300);
  const { error } = await supabase
    .from("video_jobs")
    .insert({ kind: "pdf", pdf_path: path, title: title.trim().slice(0, 300) || fallback || null });
  if (error) {
    await supabase.storage.from("paper-uploads").remove([path]);
    return problem(error.message);
  }
  void wake(supabase);
  return null;
}

export async function reviewReel(job: VideoJob, edits: { lines: string[]; headings: string[]; photos: string[]; tags: string[]; summary: string; details: string } | null) {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  const { error } = await supabase.rpc("review_reel", {
    job_id: job.id, expected_revision: job.revision, edits,
  });
  if (error) return error.message;
  if (edits) void wake(supabase);
  return null;
}

export async function removeJob(job: VideoJob): Promise<string | null> {
  const supabase = await getSupabase();
  if (!supabase) return NOT_SET_UP;
  const { error } = await supabase.from("video_jobs").delete().eq("id", job.id);
  return error ? "Could not remove it. Try again." : null;
}

export function useVideoJobs(): { jobs: VideoJob[]; loading: boolean; refresh: () => void; signedIn: boolean } {
  const { status, account } = useAuth();
  const userId = status === "signed-in" ? (account?.id ?? null) : null;
  const [jobs, setJobs] = useState<VideoJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((value) => value + 1), []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void (async () => {
      const supabase = await getSupabase();
      if (!supabase) return;
      const { data } = await supabase
        .from("video_jobs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      if (cancelled) return;
      setJobs((data ?? []).map((row) => toJob(row as Record<string, unknown>)).filter((job): job is VideoJob => job !== null));
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, tick]);

  const busy = jobs.some((job) => job.status === "queued" || job.status === "working");
  useEffect(() => {
    if (!userId || !busy) return;
    const timer = setInterval(refresh, POLL_MS);
    return () => clearInterval(timer);
  }, [userId, busy, refresh]);

  return { jobs: userId ? jobs : [], loading: userId ? loading : false, refresh, signedIn: Boolean(userId) };
}
