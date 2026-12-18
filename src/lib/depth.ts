export const levels = ["quick", "standard", "deep"] as const;
export type Level = (typeof levels)[number];
export type Depth = { mode: Level | "auto"; learned: Level; last?: string; streak: number };
export const initialDepth: Depth = { mode: "auto", learned: "standard", streak: 0 };

export function parseDepth(raw: string | null): Depth {
  try {
    const value = JSON.parse(raw ?? "null");
    if (
      !value ||
      !levels.includes(value.learned) ||
      (value.mode !== "auto" && !levels.includes(value.mode)) ||
      ![-1, 0, 1].includes(value.streak) ||
      (value.last !== undefined && typeof value.last !== "string")
    )
      return initialDepth;
    return value;
  } catch {
    return initialDepth;
  }
}

export function effectiveLevel(value: Depth): Level {
  return value.mode === "auto" ? value.learned : value.mode;
}

// A single surprising fact is weak evidence. Require two different questions
// at the current level. Replaying a question or opening a harder shared link
// should never move the reader up or down.
export function learn(value: Depth, level: Level, key: string, right: boolean): Depth {
  if (value.mode !== "auto" || level !== value.learned || value.last === key) return value;
  const sign = right ? 1 : -1;
  if (value.streak !== sign) return { ...value, streak: sign, last: key };
  const index = Math.min(2, Math.max(0, levels.indexOf(level) + sign));
  return { mode: "auto", learned: levels[index]!, last: key, streak: 0 };
}
