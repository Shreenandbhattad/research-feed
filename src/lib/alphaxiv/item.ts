import type { Author, FeedItem, VideoExplainer } from "../feed/types";
import type { Collection } from "./types";

const ARXIV_ID = /^\d{4}\.\d{4,5}(v\d+)?$/;
const ALPHAXIV_PAGE = "https://www.alphaxiv.org/abs/";

export type AlphaxivPaper = {
  id: string;
  title: string;
  summary: string;
  authors: Author[];
  topics: string[];
  publishedAt: string | null;
  pageUrl: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  explainer: VideoExplainer | null;
  details?: string | null;
};

export function whyRecommended(collection: Collection, rank: number): string {
  return collection.sort === "Hot"
    ? `#${rank} on alphaXiv ${collection.label}`
    : `#${rank} in alphaXiv ${collection.label}`;
}

export function alphaxivPaperToItem(paper: AlphaxivPaper, collection: Collection, rank: number): FeedItem {
  const pageUrl = (paper.pageUrl ?? `${ALPHAXIV_PAGE}${encodeURIComponent(paper.id)}`).split("#")[0]!;
  const onArxiv = ARXIV_ID.test(paper.id);
  return {
    id: `alphaxiv:${paper.id}`,
    sourceType: "paper",
    sourceStatus: "preprint",
    title: paper.title,
    summary: paper.summary,
    authors: paper.authors,
    publisher: onArxiv ? "arXiv" : null,
    publishedAt: paper.publishedAt,
    canonicalUrl: onArxiv ? `https://arxiv.org/abs/${paper.id}` : pageUrl,
    topics: paper.topics,
    entities: [],
    thumbnailUrl: paper.explainer?.poster ?? null,
    explainer: paper.explainer,
    details: paper.details ?? null,
    storyIds: [],
    whyRecommended: whyRecommended(collection, rank),
    origin: { provider: "alphaxiv", label: collection.label, rank },
    community: {
      name: "alphaXiv",
      url: pageUrl,
      discussionUrl: `${pageUrl}#discussion`,
      views: paper.views,
      likes: paper.likes,
      comments: paper.comments,
    },
  };
}
