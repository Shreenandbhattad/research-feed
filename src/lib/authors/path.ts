export function authorPath(name: string): string {
  return `/author?name=${encodeURIComponent(name.trim())}`;
}
