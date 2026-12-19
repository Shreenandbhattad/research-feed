import "server-only";
import type { AppConfig } from "../config";
import { fetchJson, mapWithConcurrency, redact, UpstreamError } from "../alphaxiv/http";
import type { FeedItem } from "../feed/types";
import { buildWorksUrl, parseWorksResponse, workToItem } from "./works";

const CONCURRENCY = 5;

export async function loadOpenAlexBuckets(config: AppConfig): Promise<(FeedItem[] | null)[]> {
  const { fields, perField, days, apiKey } = config.openAlex;
  const today = new Date();
  return mapWithConcurrency(fields, CONCURRENCY, async (field) => {
    const url = buildWorksUrl(field, { perField, days, apiKey, today });
    try {
      const works = parseWorksResponse(
        await fetchJson(url, { revalidateSeconds: config.cacheTtlMs / 1000, timeoutMs: 4200, retries: 0 }),
      );
      if (works === null) {
        throw new UpstreamError("The OpenAlex response had no results list", null, redact(url));
      }
      return works.map((work, index) => workToItem(work, field, index + 1));
    } catch (error) {
      console.warn(`[feed] OpenAlex ${field.label} failed: ${error instanceof Error ? error.message : String(error)}`);
      return null;
    }
  });
}
