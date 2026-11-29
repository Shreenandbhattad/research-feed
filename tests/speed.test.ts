import { describe, expect, it } from "vitest";
import { parseSpeed, speedLabel } from "@/lib/client/speed";

describe("speed", () => {
  it("reads a saved speed and falls back to 1x", () => {
    expect(parseSpeed("1.5")).toBe(1.5);
    expect(parseSpeed("2")).toBe(2);
    expect(parseSpeed("3")).toBe(1);
    expect(parseSpeed("fast")).toBe(1);
    expect(parseSpeed(null)).toBe(1);
  });

  it("labels each speed", () => {
    expect([1, 1.5, 2].map((value) => speedLabel(value as 1 | 1.5 | 2))).toEqual(["1x", "1.5x", "2x"]);
  });
});
