import { isBroadTopic } from "../feed/topics";
import type { Doc, Index } from "./index-build";
import { cosine } from "./text";

const TOPIC_WEIGHT = 0.06;
const AUTHOR_WEIGHT = 0.2;
const MIN_SCORE = 0.03;

function shared(a: string[], b: string[]): number {
  const set = new Set(a);
  let count = 0;
  for (const value of b) if (set.has(value)) count += 1;
  return count;
}

export function similarityOf(source: Doc, doc: Doc): number {
  const topics = shared(
    source.topics.filter((topic) => !isBroadTopic(topic)),
    doc.topics.filter((topic) => !isBroadTopic(topic)),
  );
  const authors = shared(source.authors, doc.authors);
  return cosine(source.vec, doc.vec) + TOPIC_WEIGHT * Math.min(topics, 4) + (authors > 0 ? AUTHOR_WEIGHT : 0);
}

export function similarDocs(index: Index, id: string, allow: (doc: Doc) => boolean, limit: number): Doc[] {
  const source = index.byId.get(id);
  if (!source) return [];
  const title = source.item.title.trim().toLowerCase();
  return index.docs
    .filter((doc) => doc !== source && allow(doc) && doc.item.title.trim().toLowerCase() !== title)
    .map((doc) => ({ doc, score: similarityOf(source, doc) }))
    .filter((entry) => entry.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || a.doc.item.id.localeCompare(b.doc.item.id))
    .slice(0, limit)
    .map((entry) => entry.doc);
}
