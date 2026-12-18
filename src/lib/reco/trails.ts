import type { FeedItem } from "../feed/types";
import { isBroadTopic, topicLabel } from "../feed/topics";
import type { Doc, Index } from "./index-build";
import { similarityOf } from "./similar";
import { cosine, tokens } from "./text";

export const branches = ["Reels", "Papers", "Articles"] as const;
export type Branch = (typeof branches)[number];
export type Trail = Record<Branch, FeedItem[]>;

// Short newsletter descriptions often say "AI" or "LLMs" where abstracts spell them out.
const concepts: [string, RegExp][] = [
  ["Language models", /\b(llms?|language models?|chatbots?|chatgpt|gpt-\d+)\b/i],
  ["Machine learning", /\b(machine learning|deep learning|neural networks?|model training)\b/i],
  ["AI", /\b(artificial intelligence|ai|agi|llms?|language models?|chatbots?)\b/i],
  ["Robotics", /\b(robotics|robots?|autonomous driving)\b/i],
  ["Mental health", /\b(mental health|depression|anxiety|antidepressants?)\b/i],
  ["Quantum theory", /\b(quantum|qubits?)\b/i],
  ["Astronomy", /\b(astronomy|astronomers?|telescope[s]?|asteroids?|galaxies|cosmology|solar system|observatory|astrophysics)\b/i],
  ["Climate", /\b(climate|carbon emissions|global warming)\b/i],
  ["Neuroscience", /\b(brain|neuroscience|neurons?)\b/i],
];

function subjects(doc: Doc) {
  const text = [doc.item.title, doc.item.summary, ...doc.topics].join(" ");
  return concepts.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}

function connection(source: Doc, target: Doc, subject?: string): string | null {
  const author = target.item.authors.find((a) => source.authors.includes(a.name.toLowerCase()));
  if (author) return "Also by " + author.name;
  const shared = source.topics.find((t) => !isBroadTopic(t) && target.topics.includes(t));
  const words = [...source.vec].filter(([term]) => target.vec.has(term))
    .sort(([a, x], [b, y]) => y * target.vec.get(b)! - x * target.vec.get(a)!);
  const terms = new Map<string, string>();
  for (const word of (source.item.title + " " + source.item.summary).match(/[\p{L}\d]+/gu) ?? []) {
    const key = tokens(word)[0];
    if (key && !terms.has(key)) terms.set(key, word);
  }
  const matches = words.map(([key]) => terms.get(key)).filter(Boolean);
  if (matches.length >= 2 || (matches.length && cosine(source.vec, target.vec) >= 0.08)) {
    return "Shared terms · " + matches.slice(0, 3).join(" / ");
  }
  return shared ? "Shared topic · " + topicLabel(shared) : subject ? "Related field · " + subject : null;
}

export function researchTrail(index: Index, source: Doc, ancestors: string[]): Trail {
  const trail: Trail = { Reels: [], Papers: [], Articles: [] };
  const visited = new Set([...ancestors, source.item.id]);
  const titles = new Set([source.item.title.trim().toLowerCase()]);
  const roots = subjects(source);
  const candidates = index.docs.filter((doc) => !visited.has(doc.item.id))
    .map((doc) => {
      const subject = roots.length ? subjects(doc).find((name) => roots.includes(name)) : undefined;
      return { doc, subject, score: similarityOf(source, doc) + (subject ? (subject === "AI" ? 0.045 : 0.075) : 0) };
    })
    .filter(({ score }) => score >= 0.045)
    .sort((a, b) => b.score - a.score || a.doc.item.id.localeCompare(b.doc.item.id));
  for (const { doc, subject } of candidates) {
    const item = doc.item;
    const bucket = item.explainer ? trail.Reels : item.sourceType === "paper" ? trail.Papers : trail.Articles;
    const title = item.title.trim().toLowerCase();
    if (bucket.length >= 8 || titles.has(title)) continue;
    const reason = connection(source, doc, subject);
    if (!reason) continue;
    titles.add(title);
    bucket.push({ ...item, whyRecommended: reason });
  }
  return trail;
}
