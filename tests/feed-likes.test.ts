import { describe, expect, it } from "vitest";
import { followerLikes, indexFeedLikes } from "@/lib/social/feed-likes";

const row = {
  id: "person1",
  username: "sun",
  display_name: "Sun",
  created_at: "2026-01-01T00:00:00Z",
  item_id: "a",
};

describe("For You likes", () => {
  it("keeps exact post and viewer boundaries even for people with identical names", () => {
    const index = indexFeedLikes(
      "viewer",
      followerLikes([
        row,
        { ...row, id: "viewer" },
        { ...row, id: "person2", username: "sun2", created_at: "2026-02-01T00:00:00Z" },
        { ...row, item_id: "b" },
      ]),
    );
    expect(index.get("a")?.map((person) => person.username)).toEqual(["sun2", "sun"]);
    expect(index.get("b")?.map((person) => person.username)).toEqual(["sun"]);
    expect(index.has("c")).toBe(false);
  });
  it("counts a mutual friend who also shares with followers once", () => {
    const [like] = followerLikes([row]);
    if (!like) throw Error("Expected a like");
    expect(indexFeedLikes("viewer", [like, like]).get("a")).toHaveLength(1);
  });
  it("ignores missing migrations, broken profiles and malformed likes", () => {
    expect(followerLikes(null)).toEqual([]);
    expect(followerLikes([null, {}, { ...row, created_at: "invalid" }, { ...row, item_id: null }])).toEqual([]);
  });
});
