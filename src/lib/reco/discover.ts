import { interleave } from "../feed/merge";
import type { Level } from "../depth";
import type { FeedItem } from "../feed/types";
import type { Index } from "./index-build";
import { searchCatalog } from "./search";
import { researchTrail } from "./trails";

// Reuse ordered results during scroll. Only public catalog data enters this cache.
// Each catalog has its own bounded eviction list so a refresh also refreshes matches.
const cache = new WeakMap<Index, Map<string, FeedItem[]>>();
export function discover(index: Index, query: string, root: string, level: Level, recent = false) {
  const entries = cache.get(index) ?? new Map<string, FeedItem[]>();
  const key = JSON.stringify([query.toLowerCase(), root, level, recent]);
  const found = entries.get(key);
  if (found) return found;
  const source = index.byId.get(root);
  let matches: FeedItem[];
  if (source) {
    const { Reels, Articles, Papers } = researchTrail(index, source, [], 100);
    matches = interleave(level === "quick" ? [Articles, Reels, Papers] : [Papers, Articles, Reels]);
  } else if (root) return [];
  else {
    matches = searchCatalog(index, query, 300).map((hit) => index.byId.get(hit.id)!.item);
    // Vary the format and publisher within each group of closely ranked hits.
    const mixed: FeedItem[] = [];
    for (let i = 0; i < matches.length; i += 9) {
      const groups = new Map<string, FeedItem[]>();
      const batch = matches.slice(i, i + 9);
      const priority = (p: FeedItem) =>
        level === "quick"
          ? Number(!!p.explainer || p.sourceType !== "paper")
          : level === "deep"
            ? Number(p.sourceType === "paper")
            : 0;
      for (const item of batch.sort((a, b) => priority(b) - priority(a))) {
        const key = item.publisher || item.origin.label;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(item);
      }
      mixed.push(...interleave([...groups.values()]));
    }
    matches = mixed;
  }
  if (recent)
    matches.sort((a, b) => (Date.parse(b.publishedAt || "") || 0) - (Date.parse(a.publishedAt || "") || 0));
  if (entries.size >= 48) entries.delete(entries.keys().next().value!);
  entries.set(key, matches);
  cache.set(index, entries);
  return matches;
}
