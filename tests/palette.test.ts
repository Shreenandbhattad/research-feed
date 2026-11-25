import { describe, expect, it } from "vitest";
import { initials, PALETTE, pickColor, pixelBlocks } from "@/lib/palette";

describe("palette helpers", () => {
  it("picks the same palette colour for the same seed", () => {
    expect(pickColor("alphaxiv:2611.24778")).toBe(pickColor("alphaxiv:2611.24778"));
    expect(PALETTE).toContain(pickColor("anything"));
  });

  it("makes deterministic pixel blocks inside the frame", () => {
    const blocks = pixelBlocks("seed", 6);
    expect(blocks).toEqual(pixelBlocks("seed", 6));
    expect(blocks).toHaveLength(6);
    for (const block of blocks) {
      expect(block.x).toBeGreaterThanOrEqual(0);
      expect(block.x).toBeLessThan(90);
      expect(block.y).toBeLessThan(80);
      expect(block.size).toBeGreaterThanOrEqual(8);
    }
  });

  it("builds initials from names", () => {
    expect(initials("Shreenand Bhattad")).toBe("SB");
    expect(initials("Yann LeCun")).toBe("YL");
    expect(initials("arXiv")).toBe("AR");
    expect(initials("  ")).toBe("?");
  });
});
