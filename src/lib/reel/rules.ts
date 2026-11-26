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
    { pattern: /\b(?:is|are) (?:thin|scarce|limited|unclear|unknown|mixed|lacking)\b/i, weight: 1 },
    { pattern: /\b(?:question|puzzle|challenge|problem|gap|debate)s?\b/i, weight: 1 },
  ],
  method: [
    { pattern: strong("propose[sd]?|introduce[sd]?|develop(?:s|ed)?|design(?:s|ed)?|build[s]?|built|construct(?:s|ed)?|train(?:s|ed)?|fine-tune[sd]?|use[sd]?|exploit(?:s|ed)?|leverage[sd]?|combine[sd]?|collect(?:s|ed)?|assemble[sd]?|compile[sd]?|conduct(?:s|ed)?|run[s]?|ran|employ(?:s|ed)?|analy[sz]e[sd]?|estimate[sd]?|formali[sz]e[sd]?|model(?:s|ed|led)?|simulate[sd]?|draw[s]? on"), weight: 3 },
    { pattern: /\b(?:using|based on|drawing on|leveraging|relying on)\b/i, weight: 1 },
    { pattern: /\b(?:framework|algorithm|dataset|sample|experiments?|survey|panel|archives?|archival|interviews?|field study|regression|simulations?|natural experiments?)\b/i, weight: 1 },
  ],
  result: [
    { pattern: strong("find[s]?|found|show[s]?|showed|shown|document(?:s|ed)?|demonstrate[sd]?|observe[sd]?|report(?:s|ed)?|uncover(?:s|ed)?|reveal(?:s|ed)?"), weight: 3 },
    { pattern: /\b(?:results?|findings?|evidence|estimates?|analys[ie]s) (?:show|suggest|indicate|reveal|demonstrate)/i, weight: 3 },
    { pattern: /\b(?:outperform\w*|improv\w*|increas\w*|reduc\w*|decreas\w*|achiev\w*|raises?|lowers?|predicts?|associated with|leads? to|causally)\b/i, weight: 1 },
    { pattern: /\b(?:falls?|fell|rises?|rose|drops?|dropped|grow[s]?|grew|gains?|reach(?:es|ed)?|averag(?:es|ed)|match(?:es|ed)|exceed(?:s|ed)?|beats?|cuts?|lifts?|higher|lower|above|below|than)\b/i, weight: 1 },
  ],
  caveat: [
    { pattern: /\bhowever\b|\blimitations?\b|\bcaveats?\b/i, weight: 2 },
    { pattern: /\b(?:is|are) (?:only |largely |mostly )?(?:limited|restricted|confined) to\b|\bonly (?:when|for|in|if)\b|\bexcept\b|\bunless\b/i, weight: 2 },
    { pattern: /\bdoes not (?:establish|show|prove|imply)\b|\bsimulation-only\b|\bremains? (?:simplified|limited|unclear)\b|\bnot (?:necessarily|guaranteed)\b/i, weight: 2 },
    { pattern: /\b(?:cannot|fails? to|although|despite|only a small|does not|do not|no (?:reduction|effect|evidence))\b/i, weight: 1 },
  ],
  takeaway: [
    { pattern: /\b(?:implications?|policymakers|these (?:results|findings)|our (?:results|findings)|we conclude)\b/i, weight: 2 },
    { pattern: /\b(?:suggests?|implies|highlights?|underscores?|informs?)\b/i, weight: 1 },
  ],
};

const ROLES: Role[] = ["question", "method", "result", "caveat", "takeaway"];
const MIN_CUE: Record<Role, number> = { question: 1, method: 2, result: 2, caveat: 2, takeaway: 2 };
const MIN_SCENES = 2;
const MAX_WORDS = 30;
const MIN_SENTENCE_WORDS = 6;
const MAX_SENTENCES = 24;
const EARLY_CAVEAT = 0.4;
const BOILERPLATE =
  /https?:\/\/|doi\.org|\bsupplemental material\b|\bonline appendix\b|\b(?:data|code|files?) (?:is|are) (?:publicly )?available\b|\bopen access\b|\bcopyright\b|©/i;
const LONG_SENTENCE_WORDS = 22;
const LONG_WORD_LETTERS = 9;
const PLAIN_SHARE = 0.2;

const SIGN = "[−+-]?";

const FIGURE_PATTERNS = [
  new RegExp(`${SIGN}\\$\\s?\\d+(?:[.,]\\d+)*(?:\\s?(?:million|billion|trillion|bn|m|k)\\b)?`, "i"),
  new RegExp(`${SIGN}\\d+(?:\\.\\d+)?%?\\s?[–-]\\s?\\d+(?:\\.\\d+)?\\s?(?:%|percent\\b)`, "i"),
  new RegExp(`${SIGN}\\d+(?:\\.\\d+)?\\s?(?:%|percent\\b|percentage points\\b|pp\\b|bps\\b|basis points\\b)`, "i"),
  new RegExp(`${SIGN}\\d+(?:\\.\\d+)?\\s?(?:x|×|-fold|fold|times)(?=\\W|$)`, "i"),
  new RegExp(`(?<![\\w.])${SIGN}\\d*\\.\\d+(?=[\\s,;)]|$)`, "i"),
  /\b\d+(?:\.\d+)?(?=\s+(?:points|years|months|days|participants|people|respondents|countries|firms|banks|studies|subjects|tasks|benchmarks|tokens|samples)\b)/i,
];

const NON_YEAR_NUMBER = /(?<![\w.])(?!(?:19|20)\d\d\b)\d+(?:[.,]\d+)*/g;

function numberSignal(sentence: string): number {
  return (sentence.match(NON_YEAR_NUMBER)?.length ?? 0) > 0 ? 1 : 0;
}

function prior(role: Role, position: number): number {
  const peak = (center: number) => Math.max(0, 1 - Math.abs(position - center) * 2.5);
  if (role === "question") return 1.5 * (1 - position);
  if (role === "method") return peak(0.35);
  if (role === "result") return peak(0.65);
  if (role === "caveat") return position < EARLY_CAVEAT ? -2 : 0.5 * position;
  return 1.5 * position;
}

export function readabilityPenalty(sentence: string): number {
  const words = sentence.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;
  const long = words.filter((word) => word.replace(/[^A-Za-z]/g, "").length >= LONG_WORD_LETTERS).length;
  const lengthPenalty = Math.max(0, words.length - LONG_SENTENCE_WORDS) * 0.06;
  const wordPenalty = Math.max(0, long / words.length - PLAIN_SHARE) * 4;
  return lengthPenalty + wordPenalty;
}

function rawCue(sentence: string, role: Role): number {
  return CUES[role].reduce((sum, cue) => sum + (cue.pattern.test(sentence) ? cue.weight : 0), 0);
}

function cueScore(sentence: string, role: Role, index: number, last: number): number {
  let total = rawCue(sentence, role);
  if (role === "result") total += numberSignal(sentence) + (extractFigure(sentence) ? 1 : 0);
  if (role === "question" && index === 0 && rawCue(sentence, "method") < 3 && rawCue(sentence, "result") < 3) total += 1;
  if (role === "takeaway" && index === last) total += 1;
  if (role === "takeaway" && extractFigure(sentence)) total -= 1;
  return total;
}

const TRAILING_FILLER = /(?:\s+(?:and|while|the|of|to|in|on|at|by|for|with|from|as|a|an|or|but|which|that))+$/i;

function words(text: string, from: number, count: number): string {
  return text
    .slice(from)
    .split(/[;:()]|\.(?=\s|$)/)[0]!
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, count)
    .join(" ")
    .replace(/^[,\s]+|[,\s]+$/g, "")
    .replace(TRAILING_FILLER, "");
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
    .split(/;\s*|(?<!\d),\s*(?!\d)(?:and\s+|then\s+)?|\s+and then\s+|\s+then\s+/)
    .map((part) => part.trim())
    .filter((part) => wordCount(part) >= 3);
  if (parts.length < 2) return [simplify(sentence, MAX_WORDS)];
  return parts.slice(0, 4).map((part) => part[0]!.toUpperCase() + part.slice(1));
}

type Candidate = { score: number } | null;

function assignRoles(table: Candidate[][]): (Role | null)[] {
  const rows = table.length;
  const masks = 1 << ROLES.length;
  const best = Array.from({ length: rows + 1 }, () => new Array<number>(masks).fill(-Infinity));
  const choice = Array.from({ length: rows + 1 }, () => new Array<{ from: number; role: number } | null>(masks).fill(null));
  best[0]![0] = 0;
  for (let row = 0; row < rows; row += 1) {
    for (let mask = 0; mask < masks; mask += 1) {
      const here = best[row]![mask]!;
      if (here === -Infinity) continue;
      if (here > best[row + 1]![mask]!) {
        best[row + 1]![mask] = here;
        choice[row + 1]![mask] = { from: mask, role: -1 };
      }
      ROLES.forEach((_, role) => {
        const candidate = table[row]![role];
        if (!candidate || mask & (1 << role)) return;
        const next = mask | (1 << role);
        const value = here + candidate.score;
        if (value > best[row + 1]![next]!) {
          best[row + 1]![next] = value;
          choice[row + 1]![next] = { from: mask, role };
        }
      });
    }
  }
  let mask = best[rows]!.reduce((top, value, index) => (value > best[rows]![top]! ? index : top), 0);
  const roles: (Role | null)[] = new Array(rows).fill(null);
  for (let row = rows; row > 0; row -= 1) {
    const step = choice[row]![mask]!;
    roles[row - 1] = step.role >= 0 ? ROLES[step.role]! : null;
    mask = step.from;
  }
  return roles;
}

export type BuiltReel = { script: ReelScript; quality: number };

export function buildReel(summary: string): BuiltReel | null {
  const sentences = splitSentences(summary)
    .filter((sentence) => wordCount(sentence) >= MIN_SENTENCE_WORDS && !BOILERPLATE.test(sentence))
    .slice(0, MAX_SENTENCES);
  if (sentences.length < MIN_SCENES) return null;

  const last = sentences.length - 1;
  const table: Candidate[][] = sentences.map((sentence, index) => {
    const position = index / last;
    const penalty = readabilityPenalty(sentence);
    return ROLES.map((role) => {
      const cue = cueScore(sentence, role, index, last);
      if (cue < MIN_CUE[role]) return null;
      const score = cue + prior(role, position) - penalty;
      return score > 0 ? { score } : null;
    });
  });

  const roles = assignRoles(table);
  const scenes: Scene[] = [];
  let quality = 0;
  for (const role of ROLES) {
    const index = roles.indexOf(role);
    if (index < 0) continue;
    const evidence = sentences[index]!;
    quality += table[index]![ROLES.indexOf(role)]!.score;
    if (role === "method") scenes.push({ kind: "method", steps: methodSteps(evidence), evidence });
    else if (role === "result") {
      const figure = extractFigure(evidence);
      if (figure) quality += 1.5;
      scenes.push({ kind: "result", text: simplify(evidence, MAX_WORDS), figure, evidence });
    } else scenes.push({ kind: role, text: simplify(evidence, MAX_WORDS), evidence });
  }
  if (scenes.length < MIN_SCENES) return null;
  quality += scenes.length;
  return { script: { generator: "rules", scenes }, quality };
}

export function rulesReel(summary: string): ReelScript | null {
  return buildReel(summary)?.script ?? null;
}
