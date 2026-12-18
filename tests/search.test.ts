import { describe, expect, it } from "vitest";
import { buildIndex } from "@/lib/reco/index-build";
import { searchCatalog } from "@/lib/reco/search";
import { makeItem } from "./make-item";

function post(id: string, title: string, summary: string, authors: string[] = [], video = false) {
  return {
    ...makeItem(id, { video, topics: ["cs.LG"] }),
    title,
    summary,
    authors: authors.map((name) => ({ name, profileUrl: null, affiliation: null })),
  };
}

const index = buildIndex([
  post("a", "Sparse attention for long context", "Attention over long sequences.", ["Ada Lane"], true),
  post("b", "Coral reef bleaching surveys", "Field surveys of reefs in warm years."),
  post("c", "Cheap long context transformers", "A memory for long context models."),
]);

describe("searchCatalog", () => {
  it("finds posts by title words and ranks the title match first", () => {
    const hits = searchCatalog(index, "long context");
    expect(hits.map((hit) => hit.id).slice(0, 2).sort()).toEqual(["a", "c"]);
    expect(hits.map((hit) => hit.id)).not.toContain("b");
  });

  it("finds posts by author name and reports whether a reel exists", () => {
    const hit = searchCatalog(index, "ada lane")[0];
    expect(hit).toMatchObject({ id: "a", video: true, authors: ["Ada Lane"] });
  });

  it("ignores queries shorter than two letters", () => {
    expect(searchCatalog(index, " a ")).toEqual([]);
  });
});
