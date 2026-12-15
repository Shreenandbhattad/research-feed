import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { feedItemSchema } from "@/lib/feed/schema";
import { GENERATED_FILTER, SANDBOX_PROVIDER } from "@/lib/feed/types";
import { SANDBOX_ITEMS } from "@/lib/sandbox/items";

vi.mock("server-only", () => ({}));

describe("sandbox items", () => {
  it("are valid feed items from the sandbox provider with unique ids", () => {
    for (const item of SANDBOX_ITEMS) {
      expect(feedItemSchema.safeParse(item).success).toBe(true);
      expect(item.origin.provider).toBe(SANDBOX_PROVIDER);
      expect(item.explainer?.vertical).toBe(true);
    }
    expect(new Set(SANDBOX_ITEMS.map((item) => item.id)).size).toBe(SANDBOX_ITEMS.length);
  });

  it("always offer watch, listen and read, with every file in public", () => {
    for (const item of SANDBOX_ITEMS) {
      const explainer = item.explainer!;
      const files = [explainer.src, explainer.poster, explainer.captions, explainer.audio, explainer.article, item.article];
      for (const file of files) {
        expect(file).toBeTruthy();
        expect(existsSync(join(process.cwd(), "public", String(file)))).toBe(true);
      }
    }
  });

  it("put every item in the reels", async () => {
    const { getFeedPage } = await import("@/lib/feed/catalog");
    const reels = await getFeedPage(0, 50, { ...GENERATED_FILTER, videoOnly: true });
    expect(reels.items.length).toBe(SANDBOX_ITEMS.length);
  });

  it("are served by the sandbox filter and start at a requested id", async () => {
    const { getFeedPage, getFeedPageAt } = await import("@/lib/feed/catalog");
    const all = await getFeedPage(0, 50, GENERATED_FILTER);
    expect(all.items).toHaveLength(SANDBOX_ITEMS.length);
    expect(all.nextCursor).toBeNull();
    const last = SANDBOX_ITEMS[SANDBOX_ITEMS.length - 1]!;
    const second = await getFeedPageAt(last.id, 10, GENERATED_FILTER);
    expect(second.items.map((item) => item.id)).toEqual([last.id]);
    const missing = await getFeedPageAt("sandbox:nope", 10, GENERATED_FILTER);
    expect(missing.items[0]?.id).toBe(SANDBOX_ITEMS[0]!.id);
  });
});
