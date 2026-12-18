import { describe, expect, it } from "vitest";
import { inviteMailto } from "@/lib/client/invite";

describe("inviteMailto", () => {
  it("addresses the friend and links to your profile", () => {
    const link = inviteMailto("friend@example.com", "https://example.com", "asha");
    expect(decodeURIComponent(link)).toContain("Join me on CITE");
    expect(link.startsWith("mailto:friend%40example.com?subject=")).toBe(true);
    expect(decodeURIComponent(link)).toContain("https://example.com/u/asha");
  });

  it("links to the site when you have no username yet", () => {
    expect(decodeURIComponent(inviteMailto("a@b.co", "https://example.com", null))).toContain("Join me here: https://example.com");
  });
});
