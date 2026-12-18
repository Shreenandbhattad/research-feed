import { z } from "zod";
import type { FeedItem } from "./feed/types";
import type { Level } from "./depth";

export const httpsLink = z
  .string()
  .max(2048)
  .refine((s) => {
    try {
      const url = new URL(s);
      return url.protocol === "https:" && !url.username && !url.password && s.startsWith("https://");
    } catch {
      return false;
    }
  });
const media = httpsLink;
const line = z.string().trim().min(1).max(650);
const response = z.object({ question: line, answer: line, ref: z.number().int().nonnegative() });
const cut = z
  .object({
    src: media,
    poster: media,
    seconds: z.number().positive().max(600),
    hook: line,
    summary: z.string().min(1).max(1200),
    evidence: line,
    limit: line,
    lines: z.array(line).min(7).max(10),
    call: response.extend({ choices: z.array(line).min(2).max(3), correct: z.number().int().nonnegative() }),
    branches: z.array(response).length(2),
  })
  .refine(
    (c) => c.call.correct < c.call.choices.length && [c.call, ...c.branches].every((q) => q.ref < c.lines.length),
  );

export const editionsSchema = z
  .object({ quick: cut, standard: cut, deep: cut })
  .refine((cuts) =>
    Object.values(cuts).every((c) =>
      [c.src, c.poster].every(
        (url) =>
          URL.canParse(url) &&
          URL.canParse(cuts.standard.src) &&
          new URL(url).origin === new URL(cuts.standard.src).origin,
      ),
    ),
  );
export type Editions = z.infer<typeof editionsSchema>;

export function parseEditions(value: unknown, video: string | null) {
  if (!video || !value) return;
  const result = editionsSchema.safeParse(value);
  if (result.success && result.data.standard.src === video) return result.data;
}

export function videoFor(item: FeedItem, level: Level) {
  if (item.explainer?.src === "/premade/spin.mp4" && level !== "standard") {
    const asset = "/premade/spin-" + level;
    return {...item.explainer,src:asset+".mp4",poster:asset+".jpg"};
  }
  const cut = item.editions?.[level];
  return cut && item.explainer
    ? { ...item.explainer, src: cut.src, poster: cut.poster, captions: null }
    : item.explainer;
}
