export function trailPath(id: string, previous: string[] = []): string {
  const params = new URLSearchParams({ id });
  for (const entry of previous.slice(-6)) params.append("via", entry);
  return "/trail?" + params.toString();
}

export function similarPath(id: string): string {
  const params = new URLSearchParams({ similar: id, start: id });
  return `/reels?${params.toString()}`;
}
