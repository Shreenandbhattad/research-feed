import { describe, expect, it } from "vitest";
import { isKind, toKind } from "@/lib/discuss/kinds";
import { discussPath, inlines, parseBody } from "@/lib/discuss/format";
import { buildTree, countByKind, findNode, nextVote, type Comment } from "@/lib/discuss/tree";

const c = (id: string, parentId: string | null, score: number, createdAt: string, extra: Partial<Comment> = {}): Comment => ({
  id,
  itemId: "x",
  parentId,
  authorId: "u",
  author: null,
  kind: "comment",
  body: id,
  depth: 0,
  score,
  createdAt,
  editedAt: null,
  deletedAt: null,
  ...extra,
});

const comments = [
  c("a", null, 1, "2026-01-01T00:00:01Z"),
  c("b", null, 5, "2026-01-01T00:00:02Z"),
  c("a1", "a", 0, "2026-01-01T00:00:03Z"),
  c("a2", "a", 3, "2026-01-01T00:00:04Z", { kind: "take" }),
  c("a2x", "a2", 0, "2026-01-01T00:00:05Z", { kind: "question", deletedAt: "2026-01-02T00:00:00Z" }),
  c("orphan", "missing", 0, "2026-01-01T00:00:06Z"),
];

describe("discussion tree", () => {
  it("nests replies and sorts by top", () => {
    const tree = buildTree(comments, "top");
    expect(tree.map((n) => n.id)).toEqual(["b", "a", "orphan"]);
    expect(tree[1]!.children.map((n) => n.id)).toEqual(["a2", "a1"]);
    expect(tree[1]!.replies).toBe(3);
  });

  it("sorts by new and old", () => {
    expect(buildTree(comments, "new").map((n) => n.id)).toEqual(["orphan", "b", "a"]);
    expect(buildTree(comments, "old").map((n) => n.id)).toEqual(["a", "b", "orphan"]);
  });

  it("finds a node anywhere and counts labels without deleted ones", () => {
    expect(findNode(buildTree(comments, "top"), "a2x")?.id).toBe("a2x");
    expect(findNode(buildTree(comments, "top"), "nope")).toBeNull();
    const counts = countByKind(comments);
    expect(counts.take).toBe(1);
    expect(counts.question).toBe(0);
  });

  it("toggles votes like Reddit", () => {
    expect(nextVote(0, 1)).toBe(1);
    expect(nextVote(1, 1)).toBe(0);
    expect(nextVote(1, -1)).toBe(-1);
  });

  it("checks labels", () => {
    expect(isKind("take")).toBe(true);
    expect(isKind("critique")).toBe(false);
    expect(toKind("critique")).toBe("take");
    expect(toKind("resource")).toBe("evidence");
    expect(toKind("rant")).toBe("comment");
  });
});

describe("comment formatting", () => {
  it("finds links and code, leaving trailing punctuation outside links", () => {
    expect(inlines("See https://arxiv.org/abs/2605.15156, and `pip install x`.")).toEqual([
      { type: "text", text: "See " },
      { type: "link", href: "https://arxiv.org/abs/2605.15156" },
      { type: "text", text: ", and " },
      { type: "code", text: "pip install x" },
      { type: "text", text: "." },
    ]);
    expect(inlines("javascript:alert(1) and ftp://x")).toEqual([{ type: "text", text: "javascript:alert(1) and ftp://x" }]);
  });

  it("splits paragraphs and quotes", () => {
    const blocks = parseBody("> Table 2 says 54%\n> on NarrativeQA\nIs that one run?\n\nSecond point");
    expect(blocks.map((b) => b.type)).toEqual(["quote", "para", "para"]);
    expect(blocks[0]!.lines).toHaveLength(2);
  });

  it("builds discussion links", () => {
    expect(discussPath("alphaxiv:2611.1")).toBe("/discuss/alphaxiv%3A2611.1");
    expect(discussPath("sandbox:memo", "abc")).toBe("/discuss/sandbox%3Amemo#c-abc");
  });
});
