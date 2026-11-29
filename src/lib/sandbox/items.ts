import { SANDBOX_PROVIDER, type FeedItem } from "../feed/types";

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
};

const ENTRIES: Entry[] = [
  {
    slug: "memo",
    title: "MeMo: Memory as a Model",
    summary:
      "Instead of searching a document database, train a small memory model on the documents and let a frozen LLM ask it questions. Same memory, a stronger LLM on top, and NarrativeQA accuracy goes from 27% to 54%.",
    authors: [
      "Ryan Wei Heng Quek",
      "Sanghyuk Lee",
      "Alfred Wei Lun Leong",
      "Arun Verma",
      "Alok Prakash",
      "Nancy F. Chen",
      "Bryan Kian Hsiang Low",
      "Daniela Rus",
      "Armando Solar-Lezama",
    ],
    publisher: "arXiv",
    publishedAt: "2026-05-14",
    canonicalUrl: "https://arxiv.org/abs/2605.15156",
    sourceStatus: "preprint",
    topics: ["Computer Science", "Artificial intelligence"],
  },
  {
    slug: "theory-of-mind",
    title: "LLMs achieve adult human performance on higher-order theory of mind tasks",
    summary:
      "Can a language model follow what Anna thinks that Ben believes that Cara knows? A new test of nested mind reading, answered by five models and a group of adults, shows the largest models matching adults, and what seems to make the difference.",
    authors: [
      "Winnie Street",
      "John Oliver Siy",
      "Geoff Keeling",
      "Adrien Baranes",
      "Benjamin Barnett",
      "Michael McKibben",
      "Tatenda Kanyere",
      "Alison Lentz",
      "Blaise Agüera y Arcas",
      "Robin I. M. Dunbar",
    ],
    publisher: "Frontiers in Human Neuroscience",
    publishedAt: "2026-01-02",
    canonicalUrl: "https://doi.org/10.3389/fnhum.2025.1633272",
    sourceStatus: "peer-reviewed",
    topics: ["Psychology", "Artificial intelligence"],
  },
  {
    slug: "election-ai",
    title: "Artificial Intelligence in Election Campaigns: Perceptions, Penalties, and Implications",
    summary:
      "Three preregistered studies with over 7,600 Americans show people dislike deceptive AI in campaigns, yet the parties that use it pay no price, and the public turns to stricter regulation instead.",
    authors: ["Andreas Jungherr", "Adrian Rauchfleisch", "Alexander Wuttke"],
    publisher: "arXiv",
    publishedAt: "2024-08-08",
    canonicalUrl: "https://arxiv.org/abs/2408.12613",
    sourceStatus: "preprint",
    topics: ["Politics", "Artificial intelligence"],
  },
];

function toItem(entry: Entry, rank: number): FeedItem {
  const base = `/premade/${entry.slug}`;
  return {
    id: `sandbox:${entry.slug}`,
    sourceType: "paper",
    sourceStatus: entry.sourceStatus,
    title: entry.title,
    summary: entry.summary,
    authors: entry.authors.map((name) => ({ name, profileUrl: null, affiliation: null })),
    publisher: entry.publisher,
    publishedAt: entry.publishedAt,
    canonicalUrl: entry.canonicalUrl,
    topics: entry.topics,
    entities: [],
    thumbnailUrl: `${base}.jpg`,
    explainer: { src: `${base}.mp4`, poster: `${base}.jpg`, captions: `${base}.vtt`, vertical: true },
    storyIds: [],
    whyRecommended: "Explained by a Research Feed sandbox video",
    origin: { provider: SANDBOX_PROVIDER, label: "Sandbox", rank },
    community: null,
  };
}

export const SANDBOX_ITEMS: FeedItem[] = ENTRIES.map(toItem);
