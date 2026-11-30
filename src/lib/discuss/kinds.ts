export const KINDS = ["comment", "question", "evidence", "take"] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_INFO: Record<Kind, { label: string; hint: string; chip: string }> = {
  comment: { label: "Comment", hint: "Share a thought about the paper.", chip: "bg-white" },
  question: { label: "Question", hint: "Ask about a method, a figure or a claim.", chip: "bg-mac-cyan" },
  evidence: { label: "Evidence", hint: "Add data, a replication, code or a related paper. Link it.", chip: "bg-mac-green" },
  take: { label: "Take", hint: "Your view: what holds up, what does not, what it means.", chip: "bg-mac-yellow" },
};

const LEGACY: Record<string, Kind> = {
  critique: "take",
  insight: "take",
  replication: "evidence",
  resource: "evidence",
};

export function isKind(value: unknown): value is Kind {
  return typeof value === "string" && (KINDS as readonly string[]).includes(value);
}

export function toKind(value: unknown): Kind {
  if (isKind(value)) return value;
  return (typeof value === "string" && LEGACY[value]) || "comment";
}
