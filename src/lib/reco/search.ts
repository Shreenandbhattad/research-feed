import type { SourceType } from "../feed/types";
import type { Index } from "./index-build";
import { cosine, termWeights, unit } from "./text";

export type SearchHit = {
  id: string;
  title: string;
  authors: string[];
  publisher: string | null;
  year: number | null;
  sourceType: SourceType;
  video: boolean;
};

const MIN_SCORE = 0.08;

export function searchCatalog(index: Index, raw: string, limit = 20): SearchHit[] {
  const text = raw.trim().replace(/\s+/g, " ").slice(0, 200);
  if (text.length < 2) return [];
  const lower = text.toLowerCase();
  const query = unit(termWeights(text, ""));
  return index.docs
    .map((doc) => {
      const inTitle = doc.item.title.toLowerCase().includes(lower) ? 1 : 0;
      const byAuthor = doc.item.authors.some((author) => author.name.toLowerCase().includes(lower)) ? 0.8 : 0;
      const words = query.size > 0 ? cosine(query, doc.vec) : 0;
      return { doc, score: words + inTitle + byAuthor };
    })
    .filter((entry) => entry.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || (b.doc.at ?? 0) - (a.doc.at ?? 0))
    .slice(0, limit)
    .map(({ doc }) => ({
      id: doc.item.id,
      title: doc.item.title,
      authors: doc.item.authors.map((author) => author.name).slice(0, 3),
      publisher: doc.item.publisher,
      year: doc.at ? new Date(doc.at).getUTCFullYear() : null,
      sourceType: doc.item.sourceType,
      video: doc.item.explainer !== null,
    }));
}
