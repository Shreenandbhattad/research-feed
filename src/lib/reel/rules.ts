import { simplify, splitSentences, wordCount } from "./text";
import type { Figure, ReelScript, Scene } from "./types";

type Role = "question" | "method" | "result" | "caveat" | "takeaway";

const SUBJECT = String.raw`\b(?:we|i|the authors|this (?:paper|study|article|work)|our (?:paper|study))\s+(?:\w+ly\s+|then\s+|also\s+|further\s+|first\s+)?`;

const strong = (verbs: string) => new RegExp(`${SUBJECT}(?:${verbs})\\b`, "i");

type Cue = { pattern: RegExp; weight: number };

const CUES: Record<Role, Cue[]> = {
  question: [
    { pattern: strong("ask|asks|asked|study|studies|studied|examine[sd]?|investigate[sd]?|explore[sd]?|revisit[sd]?|test[s]?|tested|address(?:es|ed)?"), weight: 3 },
    { pattern: /\bwhether\b/i, weight: 2 },
    { pattern: /\blittle is known\b|\bremains? (?:unclear|unknown|open|poorly understood)\b/i, weight: 2 },
    { pattern: /\b(?:question|puzzle|challenge|problem|gap|debate)s?\b/i, weight: 1 },
  ],
  method: [
    { pattern: strong("propose[sd]?|introduce[sd]?|develop(?:s|ed)?|design(?:s|ed)?|build[s]?|built|construct(?:s|ed)?|train(?:s|ed)?|fine-tune[sd]?|use[sd]?|exploit(?:s|ed)?|leverage[sd]?|combine[sd]?|collect(?:s|ed)?|assemble[sd]?|compile[sd]?|conduct(?:s|ed)?|run[s]?|ran|employ(?:s|ed)?|analy[sz]e[sd]?|draw[s]? on"), weight: 3 },
    { pattern: /\b(?:using|based on|drawing on|leveraging|relying on)\b/i, weight: 1 },
    { pattern: /\b(?:framework|algorithm|dataset|sample|experiments?|survey|panel|archives?|archival|interviews?|field study|regression|simulations?|natural experiments?)\b/i, weight: 1 },
  ],
  result: [
    { pattern: strong("find[s]?|found|show[s]?|showed|shown|document(?:s|ed)?|demonstrate[sd]?|observe[sd]?|report(?:s|ed)?|uncover(?:s|ed)?|reveal(?:s|ed)?"), weight: 3 },
    { pattern: /\b(?:results?|findings?|evidence|estimates?|analys[ie]s) (?:show|suggest|indicate|reveal|demonstrate)/i, weight: 3 },
    { pattern: /\b(?:outperform\w*|improv\w*|increas\w*|reduc\w*|decreas\w*|achiev\w*|raises?|lowers?|predicts?|associated with|leads? to|causally)\b/i, weight: 1 },
  ],
  caveat: [
    { pattern: /\bhowever\b|\blimitations?\b|\bcaveats?\b/i, weight: 2 },
    { pattern: /\b(?:limited to|cannot|fails? to|although|despite|only a small|does not|do not|no (?:reduction|effect|evidence))\b/i, weight: 1 },
  ],
  takeaway: [
    { pattern: /\b(?:implications?|policymakers|these (?:results|findings)|our (?:results|findings)|we conclude)\b/i, weight: 2 },
    { pattern: /\b(?:suggests?|implies|highlights?|underscores?|informs?|policy|matters?)\b/i, weight: 1 },
  ],
};

const ORDER: Role[] = ["result", "method", "question", "takeaway", "caveat"];
const SCENE_ORDER: Role[] = ["question", "method", "result", "caveat", "takeaway"];
const MIN_SCENES = 2;
const MAX_WORDS = 30;
const MIN_SENTENCE_WORDS = 6;
const MIN_SCORE: Record<Role, number> = { question: 1, method: 2, result: 1, caveat: 2, takeaway: 1 };

const SIGN = "[−+-]?";

const FIGURE_PATTERNS = [
  new RegExp(`${SIGN}\\$\\s?\\d+(?:[.,]\\d+)*(?:\\s?(?:million|billion|trillion|bn|m|k)\\b)?`, "i"),
  new RegExp(`${SIGN}\\d+(?:\\.\\d+)?%?\\s?[–-]\\s?\\d+(?:\\.\\d+)?\\s?(?:%|percent\\b)`, "i"),
  new RegExp(`${SIGN}\\d+(?:\\.\\d+)?\\s?(?:%|percent\\b|percentage points\\b|pp\\b|bps\\b|basis points\\b)`, "i"),
  new RegExp(`${SIGN}\\d+(?:\\.\\d+)?\\s?(?:x|×|-fold|fold|times)(?=\\W|$)`, "i"),
  new RegExp(`(?<![\\w.])${SIGN}\\d*\\.\\d+(?=\\s+[a-z])`, "i"),
  /\b\d+(?:\.\d+)?(?=\s+(?:points|years|months|days|participants|people|respondents|countries|firms|banks|studies|subjects|tasks|benchmarks)\b)/i,
];

function score(sentence: string, role: Role, index: number, last: number): number {
  let total = CUES[role].reduce((sum, cue) => sum + (cue.pattern.test(sentence) ? cue.weight : 0), 0);
  if (role === "result" && extractFigure(sentence)) total += 1;
  if (role === "question" && index === 0) total += 1;
  if (role === "takeaway" && index === last) total += 1;
  return total;
}

function words(text: string, from: number, count: number): string {
  return text
    .slice(from)
    .split(/[;:()]|\.(?=\s|$)/)[0]!
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, count)
    .join(" ")
    .replace(/[,]$/, "");
}

export function extractFigure(sentence: string): Figure | null {
  for (const pattern of FIGURE_PATTERNS) {
    const match = sentence.match(pattern);
    if (!match || match.index === undefined) continue;
    const value = match[0].trim();
    if (/^(19|20)\d\d$/.test(value)) continue;
    const after = words(sentence, match.index + match[0].length, 6);
    const label = after.length >= 3 ? after : words(sentence.slice(0, match.index).split(/\s+/).slice(-6).join(" "), 0, 6);
    return { value, label };
  }
  return null;
}

function methodSteps(sentence: string): string[] {
  const parts = simplify(sentence, 60)
    .replace(/[.]$/, "")
    .split(/;\s*|,\s*(?:and\s+|then\s+)?|\s+and then\s+|\s+then\s+/)
    .map((part) => part.trim())
    .filter((part) => wordCount(part) >= 3);
  if (parts.length < 2) return [simplify(sentence, MAX_WORDS)];
  return parts.slice(0, 4).map((part) => part[0]!.toUpperCase() + part.slice(1));
}

export function rulesReel(summary: string): ReelScript | null {
  const sentences = splitSentences(summary).filter((sentence) => wordCount(sentence) >= MIN_SENTENCE_WORDS);
  if (sentences.length < MIN_SCENES) return null;

  const chosen = new Map<Role, string>();
  const used = new Set<number>();
  for (const role of ORDER) {
    let best = -1;
    let bestScore = 0;
    sentences.forEach((sentence, index) => {
      if (used.has(index)) return;
      const value = score(sentence, role, index, sentences.length - 1);
      if (value > bestScore) {
        best = index;
        bestScore = value;
      }
    });
    if (best >= 0 && bestScore >= MIN_SCORE[role]) {
      chosen.set(role, sentences[best]!);
      used.add(best);
    }
  }
  if (!chosen.has("question") && !used.has(0)) {
    chosen.set("question", sentences[0]!);
    used.add(0);
  }

  const scenes: Scene[] = [];
  for (const role of SCENE_ORDER) {
    const evidence = chosen.get(role);
    if (!evidence) continue;
    if (role === "method") scenes.push({ kind: "method", steps: methodSteps(evidence), evidence });
    else if (role === "result") {
      scenes.push({ kind: "result", text: simplify(evidence, MAX_WORDS), figure: extractFigure(evidence), evidence });
    } else scenes.push({ kind: role, text: simplify(evidence, MAX_WORDS), evidence });
  }
  return scenes.length >= MIN_SCENES ? { generator: "rules", scenes } : null;
}
