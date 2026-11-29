import { describe, expect, it } from "vitest";
import { cleanCode, cleanDisplayName, initialsOf, isCode, isEmail, normalizeEmail, safeNext } from "@/lib/account/validate";
import { EMPTY_LIBRARY, mergeLibraries, sameLibrary } from "@/lib/library/state";
import { makeItem } from "./make-item";

describe("account input", () => {
  it("normalises and checks emails", () => {
    expect(normalizeEmail("  Ana@Example.COM ")).toBe("ana@example.com");
    expect(isEmail("ana@example.com")).toBe(true);
    expect(isEmail("ana@example")).toBe(false);
    expect(isEmail("not an email")).toBe(false);
  });

  it("keeps only digits in a code and accepts 6 to 10 of them", () => {
    expect(cleanCode(" 123 456 ")).toBe("123456");
    expect(cleanCode("12345678901234")).toBe("1234567890");
    expect(isCode("123456")).toBe(true);
    expect(isCode("12345")).toBe(false);
  });

  it("only allows same-site paths after login", () => {
    expect(safeNext("/saved")).toBe("/saved");
    expect(safeNext("https://evil.example")).toBe("/profile");
    expect(safeNext("//evil.example")).toBe("/profile");
    expect(safeNext("/\\evil.example")).toBe("/profile");
    expect(safeNext(null)).toBe("/profile");
  });

  it("makes initials and tidy names", () => {
    expect(initialsOf("Shreenand Bhattad", null)).toBe("SB");
    expect(initialsOf(null, "ana@example.com")).toBe("AN");
    expect(initialsOf("", "")).toBe("?");
    expect(cleanDisplayName("  Ana   Lopez ")).toBe("Ana Lopez");
  });
});

describe("library merge", () => {
  it("keeps everything from both devices once", () => {
    const local = { liked: { a: makeItem("a") }, saved: {}, hidden: ["x"] };
    const remote = { liked: { b: makeItem("b") }, saved: { c: makeItem("c") }, hidden: ["x", "y"] };
    const merged = mergeLibraries(local, remote);
    expect(Object.keys(merged.liked).sort()).toEqual(["a", "b"]);
    expect(Object.keys(merged.saved)).toEqual(["c"]);
    expect(merged.hidden).toEqual(["x", "y"]);
    expect(sameLibrary(mergeLibraries(EMPTY_LIBRARY, EMPTY_LIBRARY), EMPTY_LIBRARY)).toBe(true);
  });
});
