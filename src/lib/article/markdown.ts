export type Inline = { kind: "text" | "bold" | "italic" | "math"; text: string } | { kind: "link"; text: string; href: string };

export type Block =
  | { kind: "h1" | "h2" | "h3" | "p"; inline: Inline[] }
  | { kind: "math"; text: string }
  | { kind: "quote"; lines: Inline[][] }
  | { kind: "list"; items: Inline[][] }
  | { kind: "rule" };

const TOKEN = /(\*\*[^*]+\*\*|\*[^*]+\*|\$[^$]+\$|\[[^\]]+\]\([^)\s]+\))/g;

export function inline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) out.push({ kind: "text", text: text.slice(last, index) });
    const token = match[0];
    if (token.startsWith("**")) out.push({ kind: "bold", text: token.slice(2, -2) });
    else if (token.startsWith("$")) out.push({ kind: "math", text: token.slice(1, -1) });
    else if (token.startsWith("[")) {
      const [, label, href] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token) ?? [];
      if (label && href && /^https?:\/\//.test(href)) out.push({ kind: "link", text: label, href });
      else out.push({ kind: "text", text: token });
    } else out.push({ kind: "italic", text: token.slice(1, -1) });
    last = index + token.length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r/g, "").split("\n");
  const blocks: Block[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index]!;
    if (!line.trim()) {
      index += 1;
      continue;
    }
    if (line.trim() === "$$") {
      const body: string[] = [];
      index += 1;
      while (index < lines.length && lines[index]!.trim() !== "$$") body.push(lines[index++]!);
      index += 1;
      blocks.push({ kind: "math", text: body.join(" ").trim() });
      continue;
    }
    if (line.trim() === "---") {
      blocks.push({ kind: "rule" });
      index += 1;
      continue;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({ kind: (["h1", "h2", "h3"] as const)[heading[1]!.length - 1]!, inline: inline(heading[2]!) });
      index += 1;
      continue;
    }
    if (line.startsWith(">")) {
      const quote: Inline[][] = [];
      while (index < lines.length && lines[index]!.startsWith(">")) {
        const text = lines[index++]!.replace(/^>\s?/, "");
        if (text.trim()) quote.push(inline(text));
      }
      blocks.push({ kind: "quote", lines: quote });
      continue;
    }
    if (/^-\s+/.test(line)) {
      const items: Inline[][] = [];
      while (index < lines.length && /^-\s+/.test(lines[index]!)) items.push(inline(lines[index++]!.replace(/^-\s+/, "")));
      blocks.push({ kind: "list", items });
      continue;
    }
    const paragraph: string[] = [];
    while (index < lines.length && lines[index]!.trim() && !/^(#{1,3}\s|>|-\s|\$\$|---)/.test(lines[index]!))
      paragraph.push(lines[index++]!);
    blocks.push({ kind: "p", inline: inline(paragraph.join(" ")) });
  }
  return blocks;
}
