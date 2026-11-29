export const KINDS = ["comment", "question", "critique", "insight", "replication", "resource"] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_INFO: Record<Kind, { label: string; hint: string; chip: string }> = {
  comment: { label: "Comment", hint: "Share a thought about the paper.", chip: "bg-white" },
  question: { label: "Question", hint: "Ask about something unclear: a method, a figure, a claim.", chip: "bg-mac-cyan" },
  critique: { label: "Critique", hint: "Point out a weakness, a missing control or an overclaim. Be specific.", chip: "bg-mac-orange" },
  insight: { label: "Insight", hint: "Explain what this means, connect it to other work, or simplify it.", chip: "bg-mac-yellow" },
  replication: { label: "Replication", hint: "Report trying the code, data or result yourself, and what happened.", chip: "bg-mac-green" },
  resource: { label: "Resource", hint: "Link code, data, a talk, a blog post or a related paper.", chip: "bg-mac-purple" },
};

export function isKind(value: unknown): value is Kind {
  return typeof value === "string" && (KINDS as readonly string[]).includes(value);
}
