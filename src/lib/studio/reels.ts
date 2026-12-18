import { parseEditions } from "../editions";
import { SOURCE_STATUSES, STUDIO_PROVIDER, type FeedItem, type SourceStatus } from "../feed/types";

export const STUDIO_PREFIX = "studio:";

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function link(value: unknown): string | null {
  const raw = text(value);
  if (!raw) return null;
  try {
    return new URL(raw).protocol === "https:" ? raw : null;
  } catch {
    return null;
  }
}

function strings(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(text).filter((entry): entry is string => entry !== null).slice(0, limit);
}

function status(value: unknown): SourceStatus {
  return SOURCE_STATUSES.find((entry) => entry === value) ?? "unknown";
}

export function toStudioItem(row: Record<string, unknown>, rank: number): FeedItem | null {
  const id = text(row.id);
  const src = link(row.video_url);
  const poster = link(row.poster_url);
  const captions = link(row.captions_url);
  const paper = row.paper && typeof row.paper === "object" ? (row.paper as Record<string, unknown>) : null;
  if (!id || !src || !poster || !paper) return null;
  const credits = Array.isArray(paper.images) ? paper.images.flatMap((image: Record<string, unknown> | null) => {
    const source = link(image?.source);
    const caption = text(image?.caption);
    const license = link(image?.license);
    if (!source?.startsWith("https://commons.wikimedia.org/wiki/File:") || !caption) return [];
    return [{ source, caption, license: license?.startsWith("https://creativecommons.org/") ? license : null }];
  }) : [];
  const title = text(paper.title);
  const canonicalUrl = link(paper.canonicalUrl) ?? link(row.source_url);
  if (!title || !canonicalUrl) return null;
  const editions = parseEditions(paper.editions, src);
  return {
    ...(editions ? { editions, editionId: id } : {}),
    id: `${STUDIO_PREFIX}${id}`,
    sourceType: paper.sourceType === "newsletter" || paper.sourceType === "article" ? paper.sourceType : "paper",
    sourceStatus: status(paper.sourceStatus),
    title,
    summary: text(paper.summary) ?? "",
    authors: strings(paper.authors, 30).map((name) => ({ name, profileUrl: null, affiliation: null })),
    publisher: text(paper.publisher),
    publishedAt: text(paper.publishedAt),
    canonicalUrl,
    topics: strings(paper.topics, 8),
    entities: [],
    thumbnailUrl: poster,
    details: text(paper.details),
    explainer: { src, poster, ...(credits.length ? { credits } : {}), captions: paper.openCaptions === true ? null : captions, vertical: paper.vertical === true },
    storyIds: [],
    whyRecommended: "Made in the Studio by a reader",
    origin: { provider: STUDIO_PROVIDER, label: "Studio", rank },
    community: null,
  };
}

export function toStudioItems(rows: unknown): FeedItem[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row, rank) => (row && typeof row === "object" ? toStudioItem(row as Record<string, unknown>, rank) : null))
    .filter((item): item is FeedItem => item !== null);
}
