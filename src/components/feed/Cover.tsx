import { isBroadTopic, topicLabel } from "@/lib/feed/topics";
import { SOURCE_TYPE_LABELS, type FeedItem } from "@/lib/feed/types";
import { coverColor, pixelBlocks } from "@/lib/palette";

type Props = {
  item: FeedItem;
  compact?: boolean;
};

export function Cover({ item, compact = false }: Props) {
  const blocks = pixelBlocks(item.id, compact ? 3 : 6);
  const topic = item.topics.find((name) => !isBroadTopic(name));

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ backgroundColor: coverColor(item.origin.provider, item.origin.label, item.id) }}>
      {blocks.map((block, index) => (
        <span
          key={index}
          aria-hidden="true"
          className="absolute border-2 border-black opacity-60"
          style={{
            left: `${block.x}%`,
            top: `${block.y}%`,
            width: `${block.size}%`,
            aspectRatio: "1",
            backgroundColor: block.color,
            boxShadow: "3px 3px 0 #000",
          }}
        />
      ))}
      <div aria-hidden="true" className="mac-dither absolute inset-0" />
      <div aria-hidden="true" className="mac-rainbow-h absolute inset-x-0 top-0 h-2.5 border-b-2 border-black" />
      <div className={`relative flex h-full flex-col justify-end ${compact ? "gap-1 p-2" : "gap-3 p-5"}`}>
        {!compact && (
          <div className="flex flex-wrap gap-1.5">
            <span className="mac-chip">{SOURCE_TYPE_LABELS[item.sourceType]}</span>
            {topic && <span className="mac-chip bg-mac-note">{topicLabel(topic)}</span>}
          </div>
        )}
        <p
          className={`font-pixel font-bold text-balance text-white ${
            compact ? "line-clamp-4 text-[13px] leading-tight" : "line-clamp-6 text-[26px] leading-[1.08] sm:text-[30px]"
          }`}
          style={{ textShadow: compact ? "1px 1px 0 #000" : "3px 3px 0 #000" }}
        >
          {item.title}
        </p>
      </div>
    </div>
  );
}
