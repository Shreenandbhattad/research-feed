export function normalizeLink(input: string): string | null {
  const raw = input.trim();
  if (/^(arxiv:)?\d{4}\.\d{4,5}(v\d+)?$/i.test(raw)) return `https://arxiv.org/abs/${raw.replace(/^arxiv:/i, "")}`;
  if (/^10\.\d{4,9}\/\S+$/.test(raw)) return `https://doi.org/${raw}`;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString().slice(0, 500) : null;
  } catch {
    return null;
  }
}
