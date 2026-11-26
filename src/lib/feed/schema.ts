import { z } from "zod";
import { SOURCE_STATUSES, SOURCE_TYPES, type FeedItem } from "./types";

const nullableString = z.string().nullable();

const sceneSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("question"), text: z.string(), evidence: z.string() }),
  z.object({ kind: z.literal("method"), steps: z.array(z.string()), evidence: z.string() }),
  z.object({
    kind: z.literal("result"),
    text: z.string(),
    figure: z.object({ value: z.string(), label: z.string() }).nullable(),
    evidence: z.string(),
  }),
  z.object({ kind: z.literal("caveat"), text: z.string(), evidence: z.string() }),
  z.object({ kind: z.literal("takeaway"), text: z.string(), evidence: z.string() }),
]);

export const reelScriptSchema = z.object({
  generator: z.enum(["rules", "claude"]),
  scenes: z.array(sceneSchema),
});
const nullableNumber = z.number().nullable();

export const feedItemSchema = z.object({
  id: z.string().min(1),
  sourceType: z.enum(SOURCE_TYPES),
  sourceStatus: z.enum(SOURCE_STATUSES),
  title: z.string(),
  summary: z.string(),
  authors: z.array(
    z.object({ name: z.string(), profileUrl: nullableString, affiliation: nullableString }),
  ),
  publisher: nullableString,
  publishedAt: nullableString,
  canonicalUrl: z.string().min(1),
  topics: z.array(z.string()),
  entities: z.array(z.string()),
  thumbnailUrl: nullableString,
  explainer: z.object({ src: z.string(), poster: nullableString, captions: nullableString }).nullable(),
  reel: reelScriptSchema.nullable().catch(null),
  storyIds: z.array(z.string()),
  whyRecommended: nullableString,
  origin: z.object({ provider: z.string(), label: z.string(), rank: nullableNumber }),
  community: z
    .object({
      name: z.string(),
      url: z.string(),
      discussionUrl: nullableString,
      views: nullableNumber,
      likes: nullableNumber,
      comments: nullableNumber,
    })
    .nullable(),
}) satisfies z.ZodType<FeedItem>;
