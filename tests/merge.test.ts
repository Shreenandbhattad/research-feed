import { describe, expect, it } from "vitest";
import { dedupeItems, interleave } from "@/lib/feed/merge";
import { makeItem } from "./make-item";

describe("interleave", () => {
  it("takes one item from each bucket in turn until all are empty", () => {
    const ids = interleave([
      [makeItem("a1"), makeItem("a2"), makeItem("a3")],
      [makeItem("b1")],
      [],
      [makeItem("c1"), makeItem("c2")],
    ]).map((item) => item.id);
    expect(ids).toEqual(["a1", "b1", "c1", "a2", "c2", "a3"]);
  });

  it("keeps a single bucket as it is", () => {
    expect(interleave([[makeItem("x"), makeItem("y")]]).map((item) => item.id)).toEqual(["x", "y"]);
  });
});

describe("dedupeItems", () => {
  it("drops repeated ids and repeated canonical URLs, keeping the first", () => {
    const copy = { ...makeItem("b"), canonicalUrl: "https://EXAMPLE.com/a/" };
    const ids = dedupeItems([makeItem("a"), makeItem("a"), copy, makeItem("c")]).map((item) => item.id);
    expect(ids).toEqual(["a", "c"]);
  });
});
