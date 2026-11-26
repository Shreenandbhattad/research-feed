import type { FeedItem, TopicCount } from "./types";

const BROAD_TOPICS = new Set([
  "Computer Science",
  "Mathematics",
  "Physics",
  "Statistics",
  "Biology",
  "Electrical Engineering and Systems Science",
  "Quantitative Biology",
  "Quantitative Finance",
]);

const CATEGORY_NAMES: Record<string, string> = {
  "cs.AI": "AI",
  "cs.AR": "Hardware",
  "cs.CL": "Language",
  "cs.CR": "Security",
  "cs.CV": "Vision",
  "cs.CY": "Society",
  "cs.DB": "Databases",
  "cs.DC": "Distributed",
  "cs.DS": "Algorithms",
  "cs.GR": "Graphics",
  "cs.HC": "HCI",
  "cs.IR": "Retrieval",
  "cs.IT": "Info Theory",
  "cs.LG": "Machine Learning",
  "cs.MA": "Multi-agent",
  "cs.NE": "Neural Evolution",
  "cs.OS": "Systems",
  "cs.PL": "Languages",
  "cs.RO": "Robotics",
  "cs.SD": "Sound",
  "cs.SE": "Software",
  "eess.AS": "Audio",
  "eess.IV": "Imaging",
  "eess.SP": "Signals",
  "eess.SY": "Control",
  "math.OC": "Optimization",
  "math.ST": "Statistics",
  "q-bio.NC": "Neuroscience",
  "stat.ML": "Stat ML",
};

export function isBroadTopic(topic: string): boolean {
  return BROAD_TOPICS.has(topic);
}

export function topTopics(items: FeedItem[], limit: number, pinned: string[] = []): TopicCount[] {
  const pinnedSet = new Set(pinned);
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const topic of new Set(item.topics)) {
      if (BROAD_TOPICS.has(topic) && !pinnedSet.has(topic)) continue;
      counts.set(topic, (counts.get(topic) ?? 0) + 1);
    }
  }
  const first = pinned.flatMap((name) => {
    const count = counts.get(name);
    return count ? [{ name, count }] : [];
  });
  const rest = [...counts]
    .filter(([name]) => !pinnedSet.has(name))
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
  return [...first, ...rest].slice(0, limit);
}

export function topicLabel(topic: string): string {
  const named = CATEGORY_NAMES[topic];
  if (named) return named;
  if (!/^[a-z0-9-]+$/.test(topic)) return topic;
  return topic
    .split("-")
    .filter(Boolean)
    .map((word) => word[0]!.toUpperCase() + word.slice(1))
    .join(" ");
}
