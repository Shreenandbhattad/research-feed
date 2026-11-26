export const PALETTE = ["#2ec8e6", "#ff5fa2", "#ffd12a", "#3cc45a", "#ff8a1f", "#9b6bff", "#ff3b30", "#3a7bff"];

export function hashString(value: string): number {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = ((hash << 5) + hash + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

const FIELD_COLORS: Record<string, string> = {
  Finance: "#3cc45a",
  Economics: "#ffd12a",
  Politics: "#ff3b30",
  Psychology: "#9b6bff",
  History: "#ff8a1f",
};

export function coverColor(provider: string, label: string, id: string): string {
  return (provider === "openalex" && FIELD_COLORS[label]) || pickColor(id);
}

export function pickColor(seed: string, offset = 0): string {
  return PALETTE[(hashString(seed) + offset) % PALETTE.length]!;
}

export type PixelBlock = { x: number; y: number; size: number; color: string };

export function pixelBlocks(seed: string, count: number): PixelBlock[] {
  let state = (hashString(seed) % 2147483646) + 1;
  const next = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  return Array.from({ length: count }, () => ({
    x: Math.floor(next() * 90),
    y: Math.floor(next() * 80),
    size: 8 + Math.floor(next() * 22),
    color: PALETTE[Math.floor(next() * PALETTE.length)]!,
  }));
}

export function initials(name: string): string {
  const words = name.split(/\s+/).filter((word) => /^[A-Za-z0-9]/.test(word));
  if (words.length === 0) return "?";
  const first = words[0]![0]!;
  const last = words.length > 1 ? words[words.length - 1]![0]! : (words[0]![1] ?? "");
  return (first + last).toUpperCase();
}
