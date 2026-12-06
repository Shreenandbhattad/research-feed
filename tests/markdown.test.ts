import { describe, expect, it } from "vitest";
import { inline, parseMarkdown } from "@/lib/article/markdown";

describe("parseMarkdown", () => {
  it("reads headings, paragraphs, lists, quotes and display maths", () => {
    const blocks = parseMarkdown("# Title\n\nSome **bold** text.\n\n## Part\n\n- one\n- two\n\n> quoted\n\n$$\nE = mc^{2}\n$$\n\n---");
    expect(blocks.map((block) => block.kind)).toEqual(["h1", "p", "h2", "list", "quote", "math", "rule"]);
    expect(blocks.find((block) => block.kind === "math")).toEqual({ kind: "math", text: "E = mc^{2}" });
  });

  it("only keeps web links, so nothing can run script", () => {
    expect(inline("[paper](https://arxiv.org/abs/1)")).toEqual([{ kind: "link", text: "paper", href: "https://arxiv.org/abs/1" }]);
    expect(inline("[x](javascript:alert(1))")[0]?.kind).toBe("text");
  });

  it("marks inline maths and emphasis", () => {
    expect(inline("where $d_k$ is *small*").map((part) => part.kind)).toEqual(["text", "math", "text", "italic"]);
  });
});
