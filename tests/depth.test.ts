import { expect, it } from "vitest";
import { depthStore } from "@/lib/client/depth";
import { effectiveLevel, initialDepth, learn, levels, parseDepth } from "@/lib/depth";
import { pilots, stepLevel, steps, withLevel } from "@/lib/pilot";
import { recommend } from "@/lib/reco/recommend";
import { EMPTY_PROFILE } from "@/lib/reco/profile";
import { buildIndex } from "@/lib/reco/index-build";
import { makeItem } from "./make-item";

it("moves one step after two distinct calls and respects fixed levels", () => {
  const first = learn(initialDepth, "standard", "one", true);
  expect(first.learned).toBe("standard");
  expect(learn(first, "standard", "one", true)).toBe(first);
  expect(learn(first, "deep", "two", true)).toBe(first);
  const advanced = learn(first, "standard", "two", true);
  expect(advanced.learned).toBe("deep");
  const mixed = learn(learn(advanced, "deep", "three", false), "deep", "four", true);
  expect(mixed.learned).toBe("deep");
  const down = learn(learn(initialDepth, "standard", "one", false), "standard", "two", false);
  expect(down.learned).toBe("quick");
  const fixed = { ...advanced, mode: "standard" as const };
  expect(learn(fixed, "standard", "three", false)).toBe(fixed);
  expect(effectiveLevel(fixed)).toBe("standard");
  expect(parseDepth('{"mode":"nonsense"}')).toBe(initialDepth);
});

it("keeps the device's guests and signed-in readers separate", () => {
  const a = depthStore("reader-a");
  a.set({ ...initialDepth, mode: "deep" });
  expect(depthStore("reader-a").get().mode).toBe("deep");
  expect(depthStore("reader-b").get().mode).toBe("auto");
  expect(depthStore(undefined).get().mode).toBe("auto");
});

it("links to the same question regardless of the recipient's level", () => {
  for (const p of pilots) {
    const variants = levels.map((level) => withLevel(p, level));
    expect(new Set(variants.map((p) => p.call.question)).size).toBe(3);
    expect(new Set(variants.map((p) => p.start.answer)).size).toBe(3);
    for (const edition of variants) {
      const call = edition.call;
      expect(steps(p).find((s) => s.key === call.key)).toEqual(call);
      expect(withLevel(p, stepLevel(call.key)).call).toEqual(call);
      expect(call.choices[call.correct]).toBeTruthy();
    }
  }
});

it("boosts appropriate sources while retaining both types", () => {
  const index = buildIndex([makeItem("paper"), makeItem("article", { sourceType: "article" })]);
  const scores = (depth: "quick" | "standard" | "deep") =>
    Object.fromEntries(
      recommend(index, EMPTY_PROFILE, { depth, now: 0, seed: 2, count: 2 }).map((entry) => [
        entry.doc.item.id,
        entry.score,
      ]),
    );
  expect(scores("quick").article).toBeGreaterThan(scores("standard").article!);
  expect(scores("deep").paper).toBeGreaterThan(scores("standard").paper!);
});
