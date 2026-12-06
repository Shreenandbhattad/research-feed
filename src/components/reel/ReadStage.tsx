"use client";

import { useEffect, useState } from "react";
import { parseMarkdown, type Block, type Inline } from "@/lib/article/markdown";

const cache = new Map<string, Block[]>();

function Text({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((part, index) => {
        if (part.kind === "bold") return <strong key={index}>{part.text}</strong>;
        if (part.kind === "italic") return <em key={index}>{part.text}</em>;
        if (part.kind === "math")
          return (
            <code key={index} className="rounded bg-[#eef1f6] px-1 font-mono text-[0.9em] text-[#0b1437]">
              {part.text}
            </code>
          );
        if (part.kind === "link")
          return (
            <a key={index} href={part.href} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
              {part.text}
            </a>
          );
        return <span key={index}>{part.text}</span>;
      })}
    </>
  );
}

function render(block: Block, index: number) {
  switch (block.kind) {
    case "h1":
      return (
        <h1 key={index} className="text-[22px] leading-tight font-bold text-balance">
          <Text parts={block.inline} />
        </h1>
      );
    case "h2":
      return (
        <h2
          key={index}
          className="mt-3 border-t border-black/10 pt-4 text-[12px] font-bold tracking-[0.15em] text-[#0b1437] uppercase"
        >
          <Text parts={block.inline} />
        </h2>
      );
    case "h3":
      return (
        <h3 key={index} className="text-[17px] font-bold">
          <Text parts={block.inline} />
        </h3>
      );
    case "math":
      return (
        <pre
          key={index}
          className="overflow-x-auto rounded-md bg-[#0b1437] px-3 py-2.5 font-mono text-[13px] leading-relaxed text-white"
        >
          {block.text}
        </pre>
      );
    case "quote":
      return (
        <blockquote key={index} className="border-l-4 border-[#0b1437] pl-3 text-[15px] text-[#333] italic">
          {block.lines.map((line, row) => (
            <p key={row}>
              <Text parts={line} />
            </p>
          ))}
        </blockquote>
      );
    case "list":
      return (
        <ul key={index} className="list-disc space-y-1 pl-5 text-[15px]">
          {block.items.map((item, row) => (
            <li key={row}>
              <Text parts={item} />
            </li>
          ))}
        </ul>
      );
    case "rule":
      return <hr key={index} className="border-black/10" />;
    default:
      return (
        <p key={index} className="text-[15px] leading-relaxed text-[#222]">
          <Text parts={block.inline} />
        </p>
      );
  }
}

export function ReadStage({ src, active }: { src: string; active: boolean }) {
  const [blocks, setBlocks] = useState<Block[] | null>(() => cache.get(src) ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!active || cache.has(src)) return;
    let cancelled = false;
    fetch(src)
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status)))))
      .then((text) => {
        const parsed = parseMarkdown(text);
        cache.set(src, parsed);
        if (!cancelled) setBlocks(parsed);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [src, active]);

  return (
    <div className="absolute inset-0 bg-[#f4f2ec]">
      <article className="safe-bottom h-full overflow-y-auto overscroll-contain px-5 pt-28 pb-28 text-black">
        <div className="mx-auto flex max-w-[34rem] flex-col gap-3">
          {blocks ? (
            blocks.map(render)
          ) : failed ? (
            <p className="text-[14px]">Could not load the article. Try again.</p>
          ) : (
            <div className="mac-progress w-full" />
          )}
        </div>
      </article>
    </div>
  );
}
