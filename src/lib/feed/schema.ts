import { z } from "zod";
import { SOURCE_STATUSES, SOURCE_TYPES, type FeedItem } from "./types";

const nullableString = z.string().nullable();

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
  explainer: z
    .object({
      src: z.string(),
      poster: nullableString,
      captions: nullableString,
      vertical: z.boolean().optional(),
      audio: nullableString.optional(),
      article: nullableString.optional(),
    })
    .nullable(),
  storyIds: z.array(z.string()),
  whyRecommended: nullableString,
  article: nullableString.optional(),
  citations: z.number().nullable().optional(),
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
