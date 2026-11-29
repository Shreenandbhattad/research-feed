const USERNAME = /^[a-z0-9_.]{3,20}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

export function isUsername(raw: string): boolean {
  return USERNAME.test(normalizeUsername(raw));
}

export function usernameProblem(raw: string): string | null {
  const name = normalizeUsername(raw);
  if (name.length < 3) return "Use at least 3 characters.";
  if (name.length > 20) return "Use 20 characters or fewer.";
  if (!USERNAME.test(name)) return "Use only letters, numbers, dots and underscores.";
  return null;
}

export function suggestUsername(name: string | null, email: string | null): string {
  const source = (name ?? "").trim() || (email ?? "").split("@")[0] || "";
  let base = source
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9_.]/g, "")
    .replace(/\.{2,}/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 20);
  while (base.length < 3) base += "0";
  return base;
}

export function searchTerm(raw: string): string {
  return normalizeUsername(raw).replace(/[^a-z0-9_. -]/g, "").trim().slice(0, 40);
}

export function profilePath(username: string): string {
  return `/u/${encodeURIComponent(username)}`;
}
