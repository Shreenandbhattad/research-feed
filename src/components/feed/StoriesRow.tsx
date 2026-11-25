import { topicLabel } from "@/lib/feed/topics";
import type { TopicCount } from "@/lib/feed/types";
import { initials, pickColor } from "@/lib/palette";

type Props = {
  topics: TopicCount[];
  active: string | null;
  onSelect: (topic: string | null) => void;
};

function Bubble({
  label,
  active,
  title,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={title}
      className="group flex w-[70px] flex-none flex-col items-center gap-1.5"
    >
      <span
        className={`grid size-[62px] place-items-center rounded-full p-[3px] transition group-active:scale-95 ${
          active ? "bg-black" : "mac-rainbow-ring"
        }`}
      >
        <span className="grid size-full place-items-center overflow-hidden rounded-full border-[3px] border-white">
          {children}
        </span>
      </span>
      <span
        className={`max-w-full truncate px-1 font-pixel text-[12px] font-semibold ${active ? "bg-black text-white" : ""}`}
      >
        {label}
      </span>
    </button>
  );
}

export function StoriesRow({ topics, active, onSelect }: Props) {
  return (
    <nav aria-label="Topics" className="no-scrollbar flex gap-2 overflow-x-auto border-b-2 border-black bg-white px-3 py-3">
      <Bubble label="All" active={active === null} title="Everything" onClick={() => onSelect(null)}>
        <span className="mac-rainbow-v block size-full" />
      </Bubble>
      {topics.map((topic) => {
        const label = topicLabel(topic.name);
        return (
          <Bubble
            key={topic.name}
            label={label}
            active={active === topic.name}
            title={`${label}, ${topic.count} posts`}
            onClick={() => onSelect(active === topic.name ? null : topic.name)}
          >
            <span
              className="grid size-full place-items-center font-pixel text-[17px] font-bold text-white"
              style={{ backgroundColor: pickColor(topic.name), textShadow: "2px 2px 0 #000" }}
            >
              {initials(label)}
            </span>
          </Bubble>
        );
      })}
    </nav>
  );
}
