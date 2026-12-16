export function similarPath(id: string): string {
  const params = new URLSearchParams({ similar: id, start: id });
  return `/reels?${params.toString()}`;
}
