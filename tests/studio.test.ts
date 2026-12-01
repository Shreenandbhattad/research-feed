import { describe, expect, it } from "vitest";
import { normalizeLink } from "@/lib/studio/link";

describe("normalizeLink", () => {
  it("turns arXiv ids and DOIs into links", () => {
    expect(normalizeLink("1706.03762")).toBe("https://arxiv.org/abs/1706.03762");
    expect(normalizeLink("arXiv:2203.15556v1")).toBe("https://arxiv.org/abs/2203.15556v1");
    expect(normalizeLink("10.2196/63806")).toBe("https://doi.org/10.2196/63806");
  });

  it("keeps web links and rejects everything else", () => {
    expect(normalizeLink(" https://arxiv.org/pdf/1706.03762 ")).toBe("https://arxiv.org/pdf/1706.03762");
    expect(normalizeLink("javascript:alert(1)")).toBeNull();
    expect(normalizeLink("not a link")).toBeNull();
  });
});
