import { isBroadTopic, topicLabel } from "@/lib/feed/topics";
import { SOURCE_TYPE_LABELS, type FeedItem } from "@/lib/feed/types";

// Print-style title plates for sources that don't supply a photograph.
export function Cover({ item, compact = false }: { item: FeedItem; compact?: boolean }) {
  const topic = item.topics.find((t) => !isBroadTopic(t));
  const seed = Array.from(item.id).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  const [bg, ink, tint] = [
    ["#073e41", "#effcf6", "#7de2ca"],
    ["#17294b", "#fffaf0", "#a5cffe"],
    ["#472436", "#fffbef", "#f5b79e"],
    ["#f0e7ce", "#1b3136", "#8c552c"],
    ["#202d27", "#fffbea", "#c2dc90"],
  ][seed % 5]!;
  return (
    <div
      style={{ backgroundColor: bg, color: ink }}
      className="relative flex h-full w-full flex-col justify-center gap-2 overflow-hidden px-4"
    >
      <svg
        aria-hidden
        className="absolute -right-10 h-full opacity-50"
        viewBox="0 0 200 170"
        fill="none"
        stroke={tint}
      >
        {Array.from({ length: 14 }, (_, i) =>
          seed % 2 === 0 ? (
            <ellipse
              key={i}
              cx="116"
              cy="84"
              rx={30 + i * 3}
              ry="80"
              transform={"rotate(" + (i * 9 + (seed % 60)) + " 116 84)"}
            />
          ) : (
            <path key={i} d={`M 16 ${140 + i * 5} Q 110 ${-180 + i * 17} 207 ${124 - i * 7}`} />
          ),
        )}
      </svg>
      <span
        className="relative truncate font-mono text-[11px] font-bold tracking-widest uppercase"
        style={{ color: tint }}
      >
        {SOURCE_TYPE_LABELS[item.sourceType]}
        {topic ? "   /   " + topicLabel(topic) : ""}
      </span>
      <h2
        className={
          "relative line-clamp-4 max-w-[86%] leading-[1.12] font-semibold text-balance " +
          (compact
            ? "text-sm"
            : item.title.length > 80
              ? "text-[18px] sm:text-[22px]"
              : "text-[21px] sm:text-[26px]")
        }
        style={{ fontFamily: "var(--font-serif)" }}
      >
        {item.title}
      </h2>
    </div>
  );
}
