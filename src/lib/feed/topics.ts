import type { FeedItem, TopicCount } from "./types";

const BROAD_TOPICS = new Set([
  "Computer Science",
  "Mathematics",
  "Physics",
  "Statistics",
  "Biology",
  "Economics",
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

export function topTopics(items: FeedItem[], limit: number): TopicCount[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const topic of new Set(item.topics)) {
      if (BROAD_TOPICS.has(topic)) continue;
      counts.set(topic, (counts.get(topic) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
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
