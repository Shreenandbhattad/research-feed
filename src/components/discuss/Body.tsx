import { parseBody, type Inline } from "@/lib/discuss/format";

function Line({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((part, index) =>
        part.type === "link" ? (
          <a key={index} href={part.href} target="_blank" rel="noopener noreferrer nofollow ugc" className="break-all text-mac-blue underline">
            {part.href}
          </a>
        ) : part.type === "code" ? (
          <code key={index} className="border border-black/30 bg-[#f1f1f1] px-1 font-mono text-[13px]">
            {part.text}
          </code>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

export function Body({ text }: { text: string }) {
  const blocks = parseBody(text);
  return (
    <div className="flex flex-col gap-2 text-[14px] leading-relaxed break-words">
      {blocks.map((block, index) => {
        const lines = block.lines.map((parts, line) => (
          <span key={line} className="block">
            <Line parts={parts} />
          </span>
        ));
        return block.type === "quote" ? (
          <blockquote key={index} className="border-l-4 border-black/40 bg-[#f6f6f6] py-1 pl-3 text-[#333] italic">
            {lines}
          </blockquote>
        ) : (
          <p key={index}>{lines}</p>
        );
      })}
    </div>
  );
}
