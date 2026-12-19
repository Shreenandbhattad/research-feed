import { pilots } from "../pilot";
import type { FeedItem } from "./types";

// Keep the original title, byline and publication URL on each post.
const picks = [
  ...pilots.map(p => [p.id.slice("reading:".length), p.topic as "Design" | "Robotics" | "Space", p.start.question, p.start.answer] as const),
  ["11a6873665596be87a86049e76942949", "Archaeology", "Can anchors reveal a lost harbor?", null],
  ["cefab6c75365bed42d62e3003f996cf2", "Education", "What replaces a laptop in class?", null],
  ["6602bb11663014e4d029d6f27608dc04", "History", "Who survived childhood before records began?", null],
  ["ee4f4765ef2148cf7589497e2f1daaee", "Work", "Why can faster teams slow work down?", "Ethan Mollick asks what happens when a tiny team using AI finishes work faster than the rest of the company can coordinate it."],
  ["40c380277f788ae2067f121ad939e8a8", "Wildlife", "What actually fell by 73%?", "The Living Planet Index tracks changes in monitored animal populations. What happens if you read that number as a count of every animal on Earth?"],
  ["ba8c8f2e862563dc19b217ddfcab2fd3", "Physics", "Could the universe invent your past?", "A strange thought experiment asks if a brain could briefly appear with a lifetime of memories. Physicists use it to put ideas about the universe to the test."],
  ["671bdd8a95bda612ffcdc3a7241ef23e", "Culture", "Who keeps a weaving tradition alive?", null],
  ["8594d0db11359f3e9ebee29443a10f87", "Geology", "What if the coast drops overnight?", null],
  ["038aa5f5fd4ab91620138cd28e7d668d", "Architecture", "Could you redesign the Alps?", null],
  ["a352ab7b1c795bac2518d05b1a409162", "Music", "How much can you hear in a single note?", null],
] as const;

export const shortFilms = new Map([
  ["reading:11a6873665596be87a86049e76942949", "harbor"],
  ["reading:cefab6c75365bed42d62e3003f996cf2", "classroom"],
  ["reading:6602bb11663014e4d029d6f27608dc04", "records"],
]);

const features = new Map(picks.map(([id, topic, hook, intro]) => ["reading:" + id, {topic, hook, intro}]));

export function featureFor(id: string) {
  return features.get(id);
}

export function openingPicks(items: FeedItem[], day?: number): FeedItem[] {
  const byId = new Map(items.map(item => [item.id, item]));
  const keys = [...features.keys()];
  // Keep the three films stable for shared links. Rotate the illustrated reads daily.
  if (day !== undefined) {
    const rest = keys.splice(pilots.length);
    const films = rest.filter(id => shortFilms.has(id) && byId.has(id));
    if (films.length) keys.push(films[day % films.length]!);
    const reads = rest.filter(id => !shortFilms.has(id));
    const start = day % reads.length;
    keys.push(...[...reads.slice(start), ...reads.slice(0,start)].filter(id => byId.has(id)).slice(0,2));
  }
  return keys.flatMap(id => {
    const item = byId.get(id);
    return item ? [item] : [];
  });
}

// Once the launch stories have drafts, keep finding fresh articles across publications.
export function productionList(items: FeedItem[]): FeedItem[] {
  const stories = items.filter(item => !item.explainer && item.origin.provider === "rss");
  const first = openingPicks(stories);
  const publications = new Map<string, FeedItem[]>();
  for (const item of stories) {
    if (features.has(item.id) || item.summary.length < 45) continue;
    const key = item.origin.label;
    const group = publications.get(key) ?? [];
    group.push(item);
    publications.set(key, group);
  }
  for (const group of publications.values()) {
    const score = (item: FeedItem) => {
      const date = Date.parse(item.publishedAt ?? "") || 0;
      const question = /\?|^(how|why|what|can|could)\b/i.test(item.title);
      const concrete = /\d|\b(discover|found|reveal|measure|detect|puzzle|surprise)\w*/i.test(item.summary);
      return date + 86400000 * (Number(question) * 3 + Number(concrete) * 2);
    };
    group.sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
  }
  const longest = Math.max(0, ...[...publications.values()].map(group => group.length));
  for (let i = 0; i < longest; i++) {
    for (const group of publications.values()) {
      if (group[i]) first.push(group[i]!);
    }
  }
  return first;
}
