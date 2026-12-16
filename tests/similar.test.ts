import { describe, expect, it } from "vitest";
import { buildIndex } from "@/lib/reco/index-build";
import { similarDocs } from "@/lib/reco/similar";
import { similarPath } from "@/lib/feed/similar-path";
import { readMoreText } from "@/components/reel/ReadMore";
import { makeItem } from "./make-item";

function paper(id: string, title: string, summary: string, topics: string[], authors: string[] = []) {
  return {
    ...makeItem(id, { video: true, topics }),
    title,
    summary,
    authors: authors.map((name) => ({ name, profileUrl: null, affiliation: null })),
  };
}

const items = [
  paper("a", "Sparse attention for long context transformers", "Attention over long sequences with sparse patterns.", ["cs.LG"], ["Ada Lane"]),
  paper("b", "Long context attention made cheap", "A sparse attention kernel for transformers.", ["cs.LG"]),
  paper("c", "Coral reef bleaching surveys", "Field surveys of reef bleaching in warm years.", ["Ecology"]),
  paper("d", "Scaling transformers to a million tokens", "Long context transformers with memory.", ["cs.CL"], ["Ada Lane"]),
];

describe("similarDocs", () => {
  it("ranks papers on the same idea first and leaves out unrelated ones", () => {
    const index = buildIndex(items);
    const ids = similarDocs(index, "a", () => true, 10).map((doc) => doc.item.id);
    expect(ids.slice(0, 2).sort()).toEqual(["b", "d"]);
    expect(ids).not.toContain("a");
    expect(ids).not.toContain("c");
  });

  it("respects the allow list and an unknown id", () => {
    const index = buildIndex(items);
    expect(similarDocs(index, "a", (doc) => doc.item.id !== "b", 10).map((doc) => doc.item.id)).not.toContain("b");
    expect(similarDocs(index, "missing", () => true, 10)).toEqual([]);
  });
});

describe("similarPath", () => {
  it("starts the branch on the current reel", () => {
    expect(similarPath("alphaxiv:2611.24778")).toBe("/reels?similar=alphaxiv%3A2611.24778&start=alphaxiv%3A2611.24778");
  });
});

describe("readMoreText", () => {
  it("offers the longer text only when it adds something", () => {
    const base = makeItem("x", { video: true });
    expect(readMoreText({ ...base, summary: "Short.", details: "A longer abstract." })).toBe("A longer abstract.");
    expect(readMoreText({ ...base, summary: "Same.", details: "Same." })).toBeNull();
    expect(readMoreText({ ...base, details: null })).toBeNull();
  });
});
