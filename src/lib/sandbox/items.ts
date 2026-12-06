import { SANDBOX_PROVIDER, type FeedItem } from "../feed/types";
import videos from "./videos.json";

type Entry = {
  slug: string;
  title: string;
  summary: string;
  authors: string[];
  publisher: string;
  publishedAt: string;
  canonicalUrl: string;
  sourceStatus: FeedItem["sourceStatus"];
  topics: string[];
  sourceType?: FeedItem["sourceType"];
  audio?: boolean;
  article?: boolean;
  video?: boolean;
};

const ENTRIES = videos as Entry[];

function toItem(entry: Entry, rank: number): FeedItem {
  const base = `/premade/${entry.slug}`;
  return {
    id: `sandbox:${entry.slug}`,
    sourceType: entry.sourceType ?? "paper",
    sourceStatus: entry.sourceStatus,
    title: entry.title,
    summary: entry.summary,
    authors: entry.authors.map((name) => ({ name, profileUrl: null, affiliation: null })),
    publisher: entry.publisher,
    publishedAt: entry.publishedAt,
    canonicalUrl: entry.canonicalUrl,
    topics: entry.topics,
    entities: [],
    thumbnailUrl: entry.video === false ? null : `${base}.jpg`,
    article: entry.article ? `${base}.md` : null,
    explainer: entry.video === false ? null : {
      src: `${base}.mp4`,
      poster: `${base}.jpg`,
      captions: `${base}.vtt`,
      vertical: true,
      audio: entry.audio ? `${base}.mp3` : null,
      article: entry.article ? `${base}.md` : null,
    },
    storyIds: [],
    whyRecommended: entry.video === false ? "Explained in a Citetheory article" : "Explained by a Citetheory sandbox video",
    origin: { provider: SANDBOX_PROVIDER, label: "Sandbox", rank },
    community: null,
  };
}

export const SANDBOX_ITEMS: FeedItem[] = ENTRIES.map(toItem);
