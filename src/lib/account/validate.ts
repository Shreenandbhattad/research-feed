const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  return email.length <= 254 && EMAIL.test(email);
}

export function cleanCode(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 10);
}

export function isCode(raw: string): boolean {
  return /^\d{6,10}$/.test(raw);
}

export function safeNext(raw: string | null | undefined, fallback = "/profile"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  return raw;
}

export function initialsOf(name: string | null, email: string | null): string {
  const source = (name ?? "").trim() || (email ?? "").split("@")[0] || "?";
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0]![0]! + parts[parts.length - 1]![0]! : source.slice(0, 2);
  return letters.toUpperCase();
}

export function cleanDisplayName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, 60);
}
