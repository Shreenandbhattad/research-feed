export type SeedQuery =
  | { kind: "doi"; value: string }
  | { kind: "arxiv"; value: string }
  | { kind: "openalex"; value: string }
  | { kind: "text"; value: string };

const DOI = /\b(10\.\d{4,9}\/[^\s"<>]+)/i;
const ARXIV = /(?:arxiv\.org\/(?:abs|pdf|html)\/|arxiv:\s*|^)(\d{4}\.\d{4,5})(?:v\d+)?/i;
const OPENALEX = /(?:openalex\.org\/|^)(W\d{4,12})\b/i;

export function parseSeedQuery(raw: string): SeedQuery | null {
  const value = raw.trim().slice(0, 300);
  if (value.length < 3) return null;
  const openalex = value.match(OPENALEX);
  if (openalex?.[1]) return { kind: "openalex", value: openalex[1].toUpperCase() };
  const arxiv = value.match(ARXIV);
  if (arxiv?.[1]) return { kind: "arxiv", value: arxiv[1] };
  const doi = value.match(DOI);
  if (doi?.[1]) return { kind: "doi", value: doi[1].replace(/[.,;)]+$/, "").toLowerCase() };
  return { kind: "text", value };
}

export function openAlexPath(query: SeedQuery): string | null {
  if (query.kind === "openalex") return `works/${query.value}`;
  if (query.kind === "doi") return `works/doi:${query.value}`;
  if (query.kind === "arxiv") return `works/doi:10.48550/arxiv.${query.value}`;
  return null;
}
