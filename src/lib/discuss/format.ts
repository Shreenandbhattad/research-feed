export type Inline = { type: "text"; text: string } | { type: "link"; href: string } | { type: "code"; text: string };
export type Block = { type: "para"; lines: Inline[][] } | { type: "quote"; lines: Inline[][] };

const TOKEN = /(`[^`\n]{1,200}`)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?"'\]])/g;

export function inlines(line: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const match of line.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) out.push({ type: "text", text: line.slice(last, index) });
    if (match[1]) out.push({ type: "code", text: match[1].slice(1, -1) });
    else if (match[2]) out.push({ type: "link", href: match[2] });
    last = index + match[0].length;
  }
  if (last < line.length) out.push({ type: "text", text: line.slice(last) });
  return out;
}

export function parseBody(body: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of body.replace(/\r\n?/g, "\n").split(/\n{2,}/)) {
    let current: Block | undefined;
    for (const raw of chunk.split("\n")) {
      const isQuote = /^\s*>/.test(raw);
      const text = isQuote ? raw.replace(/^\s*>\s?/, "") : raw;
      const type: Block["type"] = isQuote ? "quote" : "para";
      if (current === undefined || current.type !== type) {
        const next: Block = { type, lines: [] };
        blocks.push(next);
        current = next;
      }
      current.lines.push(inlines(text));
    }
  }
  return blocks.filter((block) => block.lines.some((line) => line.length > 0));
}

export function discussPath(itemId: string, commentId?: string): string {
  return `/discuss/${encodeURIComponent(itemId)}${commentId ? `#c-${commentId}` : ""}`;
}
