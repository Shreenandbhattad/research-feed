import { describe, expect, it } from "vitest";
import { followLabel } from "@/components/social/FollowButton";
import { mutual, notFollowedBack, toProfile } from "@/lib/client/social";
import { timeAgo } from "@/lib/social/time";
import { isUsername, normalizeUsername, profilePath, searchTerm, suggestUsername, usernameProblem } from "@/lib/social/username";

const person = (id: string) => ({ id, username: id, displayName: null, avatarUrl: null });

describe("usernames", () => {
  it("normalises and validates", () => {
    expect(normalizeUsername("  @Ana.Lopez ")).toBe("ana.lopez");
    expect(isUsername("ana_lopez.1")).toBe(true);
    expect(isUsername("an")).toBe(false);
    expect(isUsername("ana lopez")).toBe(false);
    expect(usernameProblem("ab")).toBe("Use at least 3 characters.");
    expect(usernameProblem("a".repeat(21))).toBe("Use 20 characters or fewer.");
    expect(usernameProblem("ana-lopez")).toBe("Use only letters, numbers, dots and underscores.");
    expect(usernameProblem("ana_lopez")).toBeNull();
  });

  it("suggests a valid username from a name or email", () => {
    expect(suggestUsername("Shreenand Bhattad", null)).toBe("shreenand.bhattad");
    expect(suggestUsername(null, "José.García@x.com")).toBe("jose.garcia");
    expect(suggestUsername(null, "a@x.com")).toBe("a00");
    expect(isUsername(suggestUsername("Émilie   O'Brien!!", null))).toBe(true);
  });

  it("cleans search text and builds profile paths", () => {
    expect(searchTerm("@Ana,(Lopez)*")).toBe("analopez");
    expect(profilePath("ana.lopez")).toBe("/u/ana.lopez");
  });
});

describe("relationships", () => {
  it("labels the follow button", () => {
    expect(followLabel({ iFollow: false, followsMe: false })).toBe("Follow");
    expect(followLabel({ iFollow: false, followsMe: true })).toBe("Follow back");
    expect(followLabel({ iFollow: true, followsMe: false })).toBe("Following");
    expect(followLabel({ iFollow: true, followsMe: true })).toBe("Friends");
  });

  it("finds friends and people to follow back", () => {
    const followers = [person("a"), person("b")];
    const following = [person("b"), person("c")];
    expect(mutual(followers, following).map((p) => p.id)).toEqual(["b"]);
    expect(notFollowedBack(followers, following).map((p) => p.id)).toEqual(["a"]);
  });

  it("reads profile rows safely", () => {
    expect(toProfile({ id: "x", username: "ana", display_name: " ", avatar_url: null })).toEqual({
      id: "x",
      username: "ana",
      displayName: null,
      avatarUrl: null,
    });
    expect(toProfile(null)).toBeNull();
    expect(toProfile({ username: "no id" })).toBeNull();
  });
});

describe("timeAgo", () => {
  const now = Date.parse("2026-12-01T12:00:00Z");
  it("formats recent times", () => {
    expect(timeAgo("2026-12-01T11:59:30Z", now)).toBe("just now");
    expect(timeAgo("2026-12-01T11:45:00Z", now)).toBe("15m ago");
    expect(timeAgo("2026-12-01T09:00:00Z", now)).toBe("3h ago");
    expect(timeAgo("2026-11-29T12:00:00Z", now)).toBe("2d ago");
    expect(timeAgo("2026-10-01T12:00:00Z", now)).toBe("1 Oct 2026");
    expect(timeAgo("nonsense", now)).toBe("");
  });
});
