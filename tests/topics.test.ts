import { describe, expect, it } from "vitest";
import { topicLabel, topTopics } from "@/lib/feed/topics";
import { makeItem } from "./make-item";

describe("topTopics", () => {
  it("counts topics, skips broad fields, and orders by count then first appearance", () => {
    const items = [
      makeItem("a", { topics: ["Computer Science", "cs.LG", "cs.AI"] }),
      makeItem("b", { topics: ["Computer Science", "cs.RO", "cs.LG"] }),
      makeItem("c", { topics: ["cs.AI", "cs.LG", "Mathematics"] }),
      makeItem("d", { topics: ["cs.RO"] }),
    ];
    expect(topTopics(items, 10)).toEqual([
      { name: "cs.LG", count: 3 },
      { name: "cs.AI", count: 2 },
      { name: "cs.RO", count: 2 },
    ]);
    expect(topTopics(items, 1)).toEqual([{ name: "cs.LG", count: 3 }]);
  });

  it("counts a topic once per item", () => {
    expect(topTopics([makeItem("a", { topics: ["cs.LG", "cs.LG"] })], 5)).toEqual([{ name: "cs.LG", count: 1 }]);
  });
});

describe("topicLabel", () => {
  it("names known arXiv categories and keeps everything else", () => {
    expect(topicLabel("cs.LG")).toBe("Machine Learning");
    expect(topicLabel("cs.RO")).toBe("Robotics");
    expect(topicLabel("agentic-frameworks")).toBe("Agentic Frameworks");
    expect(topicLabel("Quantum")).toBe("Quantum");
  });
});
