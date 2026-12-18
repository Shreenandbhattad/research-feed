import type { FeedItem } from "./types";

// Keep the original title, byline and publication URL on each post.
const picks = [
  ["0c79b8811363f30d892e5cdc28e81525", "Space", "Why doesn’t this asteroid fly apart?", "One giant asteroid spins once every 4.18 minutes. Its speed could offer a clue to what holds it together."],
  ["7a76077e391f5d92cd584e4eda32b0a6", "Design", "Can a robot spin seaweed into walls?", "A robot stretches fibers from brown algae over a frame. The resulting pavilion has a weakness you might guess if you’ve ever been caught in the rain."],
  ["ee4f4765ef2148cf7589497e2f1daaee", "Work", "Why can faster teams slow work down?", "Ethan Mollick asks what happens when a tiny team using AI finishes work faster than the rest of the company can coordinate it."],
  ["40c380277f788ae2067f121ad939e8a8", "Wildlife", "What actually fell by 73%?", "The Living Planet Index tracks changes in monitored animal populations. What happens if you read that number as a count of every animal on Earth?"],
  ["dbed6396cfc101638a5d406432dd173d", "Robotics", "Can a robot navigate without GPS?", "A robot sees the street from ground level. Its map shows the view from above. How can it line them up without GPS?"],
  ["ba8c8f2e862563dc19b217ddfcab2fd3", "Physics", "Could the universe invent your past?", "A strange thought experiment asks if a brain could briefly appear with a lifetime of memories. Physicists use it to put ideas about the universe to the test."],
] as const;

const features = new Map(picks.map(([id, topic, hook, intro]) => ["reading:" + id, {topic, hook, intro}]));

export function featureFor(id: string) {
  return features.get(id);
}

export function openingPicks(items: FeedItem[]): FeedItem[] {
  const byId = new Map(items.map(item => [item.id, item]));
  return [...features.keys()].flatMap(id => {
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
