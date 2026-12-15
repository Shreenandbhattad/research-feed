import { describe, expect, it } from "vitest";
import { SANDBOX_PROVIDER } from "@/lib/feed/types";
import { normalizeLink } from "@/lib/studio/link";
import { toStudioItems } from "@/lib/studio/reels";
import { dispatchRequest } from "@/lib/studio/wake";

describe("normalizeLink", () => {
  it("turns arXiv ids and DOIs into links", () => {
    expect(normalizeLink("1706.03762")).toBe("https://arxiv.org/abs/1706.03762");
    expect(normalizeLink("arXiv:2203.15556v1")).toBe("https://arxiv.org/abs/2203.15556v1");
    expect(normalizeLink("10.2196/63806")).toBe("https://doi.org/10.2196/63806");
  });

  it("keeps web links and rejects everything else", () => {
    expect(normalizeLink(" https://arxiv.org/pdf/1706.03762 ")).toBe("https://arxiv.org/pdf/1706.03762");
    expect(normalizeLink("javascript:alert(1)")).toBeNull();
    expect(normalizeLink("not a link")).toBeNull();
  });
});

const row = {
  id: "abc",
  source_url: "https://arxiv.org/abs/1803.03635",
  video_url: "https://x.supabase.co/storage/v1/object/public/studio-reels/abc/reel.mp4",
  poster_url: "https://x.supabase.co/storage/v1/object/public/studio-reels/abc/reel.jpg",
  captions_url: "https://x.supabase.co/storage/v1/object/public/studio-reels/abc/reel.vtt",
  audio_url: "https://x.supabase.co/storage/v1/object/public/studio-reels/abc/reel.mp3",
  article_url: "https://x.supabase.co/storage/v1/object/public/studio-reels/abc/reel.md",
  paper: { title: "The Lottery Ticket Hypothesis", authors: ["Jonathan Frankle", "Michael Carbin"], sourceStatus: "preprint", topics: ["Machine Learning"] },
};

describe("toStudioItems", () => {
  it("turns a public reel into a feed item with all three formats", () => {
    const [item] = toStudioItems([row]);
    expect(item?.id).toBe("studio:abc");
    expect(item?.canonicalUrl).toBe("https://arxiv.org/abs/1803.03635");
    expect(item?.explainer?.audio).toBe(row.audio_url);
    expect(item?.explainer?.article).toBe(row.article_url);
    expect(item?.origin.provider).toBe(SANDBOX_PROVIDER);
    expect(item?.authors.map((author) => author.name)).toEqual(["Jonathan Frankle", "Michael Carbin"]);
  });

  it("drops rows missing a format, a title or a safe link", () => {
    expect(toStudioItems([{ ...row, audio_url: null }])).toEqual([]);
    expect(toStudioItems([{ ...row, paper: {} }])).toEqual([]);
    expect(toStudioItems([{ ...row, video_url: "javascript:alert(1)" }])).toEqual([]);
    expect(toStudioItems("nope")).toEqual([]);
  });

  it("falls back to unknown for a strange source status", () => {
    expect(toStudioItems([{ ...row, paper: { ...row.paper, sourceStatus: "rumour" } }])[0]?.sourceStatus).toBe("unknown");
  });
});

describe("dispatchRequest", () => {
  it("builds the GitHub dispatch call", () => {
    const request = dispatchRequest("owner/paper-videos", "token");
    expect(request?.url).toBe("https://api.github.com/repos/owner/paper-videos/dispatches");
    expect(JSON.parse(String(request?.init.body))).toEqual({ event_type: "studio-job" });
  });

  it("stays off without a repo or token", () => {
    expect(dispatchRequest("", "token")).toBeNull();
    expect(dispatchRequest("owner/repo", "")).toBeNull();
    expect(dispatchRequest("owner/repo/../x", "token")).toBeNull();
  });
});
