export function normalizeLink(input: string): string | null {
  const raw = input.trim();
  let value = raw;
  const arxiv = raw.match(/^(?:arxiv:\s*)?(\d{4}\.\d{4,5}(?:v\d+)?)$/i);
  const doi = raw.match(/^(?:doi:\s*)?(10\.\d{4,9}\/\S+)$/i);
  if (arxiv) value = "https://arxiv.org/abs/" + arxiv[1];
  else if (doi) value = "https://doi.org/" + doi[1];
  else if (/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/|$)/i.test(raw)) value = "https://" + raw;
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.port) return null;
    url.hash = "";
    return url.href.length <= 500 ? url.href : null;
  } catch {
    return null;
  }
}
