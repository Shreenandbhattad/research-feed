"use client";

import "katex/dist/katex.min.css";
import katex from "katex";
import { useEffect, useState } from "react";
import { parseMarkdown, type Block, type Inline } from "@/lib/article/markdown";

const cache = new Map<string, Block[]>();

function math(text: string, display: boolean): string | null {
  try {
    return katex.renderToString(text, {
      displayMode: display,
      throwOnError: true,
      trust: false,
      strict: "ignore",
      output: "html",
    });
  } catch {
    return null;
  }
}

function Maths({ text, display }: { text: string; display: boolean }) {
  const html = math(text, display);
  if (!html) {
    return display ? (
      <pre className="overflow-x-auto rounded-md bg-[#eef1f6] px-3 py-2 font-mono text-[13px]">{text}</pre>
    ) : (
      <code className="font-mono text-[0.9em]">{text}</code>
    );
  }
  return display ? (
    <div className="overflow-x-auto py-1 text-[#0b1437]" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span dangerouslySetInnerHTML={{ __html: html }} />
  );
}

function Text({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((part, index) => {
        if (part.kind === "bold")
          return (
            <strong key={index} className="font-semibold">
              {part.text}
            </strong>
          );
        if (part.kind === "italic") return <em key={index}>{part.text}</em>;
        if (part.kind === "math") return <Maths key={index} text={part.text} display={false} />;
        if (part.kind === "link")
          return (
            <a
              key={index}
              href={part.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#0b1437] underline underline-offset-2"
            >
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
        <h1 key={index} className="text-[26px] leading-[1.15] font-bold tracking-tight text-balance">
          <Text parts={block.inline} />
        </h1>
      );
    case "h2":
      return (
        <h2 key={index} className="mt-6 text-[12px] font-bold tracking-[0.14em] text-[#0b1437] uppercase">
          <Text parts={block.inline} />
        </h2>
      );
    case "h3":
      return (
        <h3 key={index} className="mt-1 text-[18px] leading-snug font-bold">
          <Text parts={block.inline} />
        </h3>
      );
    case "math":
      return (
        <div key={index} className="my-1 rounded-lg border border-black/10 bg-white px-3 py-2">
          <Maths text={block.text} display />
        </div>
      );
    case "quote":
      return (
        <blockquote key={index} className="border-l-[3px] border-[#0b1437] pl-4 text-[16px] leading-relaxed text-[#333]">
          {block.lines.map((line, row) => (
            <p key={row}>
              <Text parts={line} />
            </p>
          ))}
        </blockquote>
      );
    case "list":
      return (
        <ul key={index} className="space-y-2 text-[16px] leading-relaxed">
          {block.items.map((item, row) => (
            <li
              key={row}
              className="relative pl-4 before:absolute before:top-[0.7em] before:left-0 before:size-1.5 before:rounded-full before:bg-[#0b1437]"
            >
              <Text parts={item} />
            </li>
          ))}
        </ul>
      );
    case "rule":
      return <hr key={index} className="my-2 border-black/10" />;
    default:
      return (
        <p key={index} className="text-[16px] leading-relaxed text-[#1f1f1f]">
          <Text parts={block.inline} />
        </p>
      );
  }
}

export function ArticleBody({ src, active = true }: { src: string; active?: boolean }) {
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
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [src, active]);

  if (failed) return <p className="text-[15px]">Could not load the article. Try again.</p>;
  if (!blocks) return <div className="mac-progress w-full" />;
  return <div className="flex flex-col gap-3.5">{blocks.map(render)}</div>;
}
