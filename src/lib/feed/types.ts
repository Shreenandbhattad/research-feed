export const SOURCE_TYPES = ["paper", "article", "blog", "newsletter", "update"] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  paper: "Paper",
  article: "Article",
  blog: "Blog",
  newsletter: "Newsletter",
  update: "Update",
};

export const SOURCE_STATUSES = [
  "peer-reviewed",
  "preprint",
  "reporting",
  "opinion",
  "press-release",
  "primary-statement",
  "unknown",
] as const;
export type SourceStatus = (typeof SOURCE_STATUSES)[number];

export const SOURCE_STATUS_LABELS: Record<SourceStatus, string> = {
  "peer-reviewed": "Peer reviewed",
  preprint: "Preprint",
  reporting: "Reporting",
  opinion: "Opinion",
  "press-release": "Press release",
  "primary-statement": "Primary statement",
  unknown: "Unclassified",
};

/** An author with an optional alphaXiv profile link. */
export type Author = {
  name: string;
  profileUrl: string | null;
  affiliation: string | null;
};

export type VideoExplainer = {
  /** 16:9 mp4 hosted on alphaXiv's explainer CDN. */
  src: string;
  poster: string | null;
  captions: string | null;
  /** 9:16 video that fills the screen instead of sitting in a 16:9 frame. */
  vertical?: boolean;
  audio?: string | null;
  article?: string | null;
};

export type Origin = {
  provider: string;
  label: string;
  rank: number | null;
};

export type Community = {
  name: string;
  url: string;
  discussionUrl: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
};

export type FeedItem = {
  id: string;
  sourceType: SourceType;
  sourceStatus: SourceStatus;
  title: string;
  summary: string;
  authors: Author[];
  publisher: string | null;
  publishedAt: string | null;
  canonicalUrl: string;
  topics: string[];
  entities: string[];
  thumbnailUrl: string | null;
  explainer: VideoExplainer | null;
  storyIds: string[];
  whyRecommended: string | null;
  article?: string | null;
  citations?: number | null;
  origin: Origin;
  community: Community | null;
};

export type FeedFilter = {
  sourceTypes: SourceType[];
  videoOnly: boolean;
  generatedOnly: boolean;
  topic: string | null;
};

export const EMPTY_FILTER: FeedFilter = { sourceTypes: [], videoOnly: false, generatedOnly: false, topic: null };

export const VIDEO_FILTER: FeedFilter = { ...EMPTY_FILTER, videoOnly: true };

export const SANDBOX_PROVIDER = "sandbox";

export const GENERATED_FILTER: FeedFilter = { ...EMPTY_FILTER, generatedOnly: true };

export type TopicCount = {
  name: string;
  count: number;
};

export type FeedPage = {
  items: FeedItem[];
  /** Pass back as ?cursor= to load the next page; null when the feed is exhausted. */
  nextCursor: number | null;
  /** Total papers scanned across all lists. */
  scanned: number;
  /** Total explainers found. */
  total: number;
  sourceTypes: SourceType[];
  topics: TopicCount[];
  source: "feed-api" | "mcp" | null;
  providers: string[];
};
