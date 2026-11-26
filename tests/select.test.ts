import { describe, expect, it } from "vitest";
import { pickReelItems } from "@/lib/reel/select";
import { makeItem } from "./make-item";

const STRONG = [
  "Climate shocks may weaken bank lending, but evidence on the mechanism is thin.",
  "We study how flood damage affects small business loans across 2,400 counties.",
  "We combine county loan records with satellite flood maps and compare affected and unaffected counties.",
  "Loans fall by 8% in the year after a flood and recover slowly.",
  "The effect is limited to counties without flood insurance.",
  "These findings suggest insurance coverage can protect local credit.",
].join(" ");

const MEDIUM = [
  "We study how tax changes affect household spending in a panel of regions.",
  "We estimate a panel model that links regional tax changes to retail sales over twelve years.",
  "Spending falls by 3% after the policy change.",
].join(" ");

const WEAK = "This note discusses markets and institutions in general terms. It offers a short opinion on their future.";

function withSummary(id: string, summary: string) {
  return { ...makeItem(id), summary };
}

describe("pickReelItems", () => {
  it("gives reels to the best candidates, not the first ones", () => {
    const items = [withSummary("weak", WEAK), withSummary("medium", MEDIUM), withSummary("strong", STRONG)];
    const picked = pickReelItems(items, 1);
    expect(picked.map((item) => [item.id, item.reel !== null])).toEqual([
      ["weak", false],
      ["medium", false],
      ["strong", true],
    ]);
  });

  it("keeps the original order and gives reels to as many as asked", () => {
    const items = [withSummary("a", STRONG), withSummary("b", WEAK), withSummary("c", MEDIUM)];
    const picked = pickReelItems(items, 2);
    expect(picked.map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(picked.filter((item) => item.reel !== null).map((item) => item.id)).toEqual(["a", "c"]);
  });

  it("skips items that already have a video and items too weak to explain", () => {
    const withVideo = { ...withSummary("video", STRONG), explainer: { src: "https://example.com/v.mp4", poster: null, captions: null } };
    const picked = pickReelItems([withVideo, withSummary("weak", WEAK)], 2);
    expect(picked.every((item) => item.reel === null)).toBe(true);
  });

  it("does nothing when no reels are asked for", () => {
    const items = [withSummary("a", STRONG)];
    expect(pickReelItems(items, 0)).toEqual(items);
  });

  it("only looks at the first candidates of a long list", () => {
    const filler = Array.from({ length: 20 }, (_, index) => withSummary(`weak${index}`, WEAK));
    const picked = pickReelItems([...filler, withSummary("late-strong", STRONG)], 1);
    expect(picked.every((item) => item.reel === null)).toBe(true);
  });
});
