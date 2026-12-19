import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compareVersions, RELEASES } from "@/lib/changelog/releases";
import { pilotPage } from "@/lib/feed/reading";

const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as { version: string };

describe("What's new", () => {
  it("has a note for the current app version, on top", () => {
    expect(RELEASES[0]?.version).toBe(pkg.version);
  });

  it("opens each featured reel at the intended film", () => {
    for (const { reels } of RELEASES) {
      for (const { id } of reels ?? []) {
        const film = pilotPage(true, id)?.items[0];
        expect(film?.id).toBe(id);
        expect(film?.explainer?.src).toBeTruthy();
      }
    }
  });

  it("lists releases newest first, with unique versions and real dates", () => {
    for (let index = 1; index < RELEASES.length; index += 1) {
      expect(compareVersions(RELEASES[index - 1]!.version, RELEASES[index]!.version)).toBeGreaterThan(0);
      expect(RELEASES[index - 1]!.date >= RELEASES[index]!.date).toBe(true);
    }
    for (const release of RELEASES) {
      expect(release.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(release.date))).toBe(false);
      expect(release.title.length).toBeGreaterThan(0);
      expect(release.highlights.length).toBeGreaterThan(0);
    }
  });

  it("compares versions numerically", () => {
    expect(compareVersions("0.10.0", "0.9.0")).toBeGreaterThan(0);
    expect(compareVersions("1.0.0", "1.0.0")).toBe(0);
  });
});
