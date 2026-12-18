import { editionsSchema, httpsLink } from "../editions";
import { z } from "zod";
import { SOURCE_STATUSES, SOURCE_TYPES, type FeedItem } from "./types";

const external = z
  .string()
  .max(2048)
  .url()
  .regex(/^https?:\/\//i);
const asset = z.union([httpsLink, z.string().regex(/^\/premade\/[\w-]+\.(?:jpg|webp|mp4|vtt)$/)]);
const nullableString = z.string().nullable();

const nullableNumber = z.number().nullable();

export const feedItemSchema = z.object({
  id: z.string().min(1),
  sourceType: z.enum(SOURCE_TYPES),
  sourceStatus: z.enum(SOURCE_STATUSES),
  title: z.string(),
  summary: z.string(),
  authors: z.array(z.object({ name: z.string(), profileUrl: external.nullable(), affiliation: nullableString })),
  publisher: nullableString,
  publishedAt: nullableString,
  canonicalUrl: external,
  topics: z.array(z.string()),
  entities: z.array(z.string()),
  thumbnailUrl: nullableString,
  editionId: z
    .string()
    .regex(/^[a-zA-Z0-9-]{1,80}$/)
    .optional(),
  editions: editionsSchema.optional(),
  explainer: z
    .object({
      src: asset,
      poster: asset.nullable(),
      captions: asset.nullable(),
      credits: z
        .array(z.object({ source: httpsLink, caption: z.string().max(400), license: httpsLink.nullable() }))
        .max(20)
        .optional(),
      vertical: z.boolean().optional(),
    })
    .nullable(),
  storyIds: z.array(z.string()),
  whyRecommended: nullableString,
  details: nullableString.optional(),
  citations: z.number().nullable().optional(),
  origin: z.object({ provider: z.string(), label: z.string(), rank: nullableNumber }),
  community: z
    .object({
      name: z.string(),
      url: external,
      discussionUrl: external.nullable(),
      views: nullableNumber,
      likes: nullableNumber,
      comments: nullableNumber,
    })
    .nullable(),
}) satisfies z.ZodType<FeedItem>;
