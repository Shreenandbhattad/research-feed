import type { FeedItem } from "../feed/types";
import { buildReel } from "./rules";
import { verifyReel } from "./verify";

const CANDIDATES = 15;
const MIN_SCENES = 3;
const MIN_QUALITY = 8;

type Ranked = { index: number; quality: number; script: NonNullable<FeedItem["reel"]> };

export function pickReelItems(items: FeedItem[], count: number): FeedItem[] {
  if (count <= 0) return items;
  const ranked: Ranked[] = [];
  items.slice(0, CANDIDATES).forEach((item, index) => {
    if (item.explainer || item.reel) return;
    const built = buildReel(item.summary);
    if (!built) return;
    const { script } = verifyReel(built.script, item.summary);
    if (!script || script.scenes.length < MIN_SCENES) return;
    if (!script.scenes.some((scene) => scene.kind === "result")) return;
    if (built.quality < MIN_QUALITY) return;
    ranked.push({ index, quality: built.quality, script });
  });
  const chosen = new Map(
    ranked
      .sort((a, b) => b.quality - a.quality || a.index - b.index)
      .slice(0, count)
      .map((entry) => [entry.index, entry.script]),
  );
  return items.map((item, index) => {
    const script = chosen.get(index);
    return script ? { ...item, reel: script } : item;
  });
}
