export type Figure = {
  value: string;
  label: string;
};

export type Scene =
  | { kind: "question"; text: string; evidence: string }
  | { kind: "method"; steps: string[]; evidence: string }
  | { kind: "result"; text: string; figure: Figure | null; evidence: string }
  | { kind: "caveat"; text: string; evidence: string }
  | { kind: "takeaway"; text: string; evidence: string };

export type SceneKind = Scene["kind"];

export type ReelScript = {
  generator: "rules" | "claude";
  scenes: Scene[];
};

export const SCENE_LABELS: Record<SceneKind, string> = {
  question: "The question",
  method: "How they did it",
  result: "What they found",
  caveat: "The catch",
  takeaway: "Why it matters",
};
