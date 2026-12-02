import { describe, expect, it } from "vitest";
import { inviteMailto } from "@/lib/client/invite";

describe("inviteMailto", () => {
  it("addresses the friend and links to your profile", () => {
    const link = inviteMailto("friend@example.com", "https://citetheory.app", "asha");
    expect(link.startsWith("mailto:friend%40example.com?subject=")).toBe(true);
    expect(decodeURIComponent(link)).toContain("https://citetheory.app/u/asha");
  });

  it("links to the site when you have no username yet", () => {
    expect(decodeURIComponent(inviteMailto("a@b.co", "https://citetheory.app", null))).toContain("Join me here: https://citetheory.app");
  });
});
