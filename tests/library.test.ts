import { describe, expect, it } from "vitest";
import {
  EMPTY_LIBRARY,
  hideItem,
  parseLibrary,
  serializeLibrary,
  toggleLike,
  toggleSave,
  unhideAll,
} from "@/lib/library/state";
import { makeItem } from "./make-item";

const A = makeItem("a");
const B = makeItem("b");

describe("library state", () => {
  it("toggles likes and saves without touching the other list", () => {
    const liked = toggleLike(EMPTY_LIBRARY, A);
    expect(Object.keys(liked.liked)).toEqual(["a"]);
    expect(liked.saved).toEqual({});
    expect(toggleLike(liked, A).liked).toEqual({});

    const saved = toggleSave(liked, B);
    expect(Object.keys(saved.saved)).toEqual(["b"]);
    expect(Object.keys(saved.liked)).toEqual(["a"]);
    expect(toggleSave(saved, B).saved).toEqual({});
  });

  it("puts the newest saved item first", () => {
    const state = toggleSave(toggleSave(EMPTY_LIBRARY, A), B);
    expect(Object.keys(state.saved)).toEqual(["b", "a"]);
  });

  it("hides an item once and can unhide everything", () => {
    const state = hideItem(hideItem(EMPTY_LIBRARY, "a"), "a");
    expect(state.hidden).toEqual(["a"]);
    expect(unhideAll(state).hidden).toEqual([]);
  });

  it("does not change the previous state", () => {
    toggleLike(EMPTY_LIBRARY, A);
    hideItem(EMPTY_LIBRARY, "a");
    expect(EMPTY_LIBRARY).toEqual({ liked: {}, saved: {}, hidden: [] });
  });

  it("round-trips through storage", () => {
    const state = hideItem(toggleSave(toggleLike(EMPTY_LIBRARY, A), B), "c");
    expect(parseLibrary(serializeLibrary(state))).toEqual(state);
  });

  it("falls back to an empty library for missing or corrupt data", () => {
    expect(parseLibrary(null)).toEqual(EMPTY_LIBRARY);
    expect(parseLibrary("not json")).toEqual(EMPTY_LIBRARY);
    expect(parseLibrary(JSON.stringify({ liked: 4 }))).toEqual(EMPTY_LIBRARY);
  });

  it("ignores the retired reel field on stored items", () => {
    const old: Record<string, unknown> = { ...A };
    old.reel = { generator: "rules", scenes: [] };
    const raw = JSON.stringify({ liked: { a: old }, saved: {}, hidden: [] });
    expect(parseLibrary(raw).liked.a).toEqual(A);
  });

  it("drops stored items that no longer match the item shape", () => {
    const raw = JSON.stringify({ liked: { a: A, x: { id: "x" } }, saved: {}, hidden: ["z"] });
    expect(parseLibrary(raw)).toEqual({ liked: { a: A }, saved: {}, hidden: ["z"] });
  });
});
