const ABBREVIATION = /\b(e\.g|i\.e|et al|vs|etc|fig|figs|eq|eqs|approx|cf|no|dr|prof|u\.s|u\.k|e\.u)\.$/i;
const BOUNDARY = /[.!?](?=\s+["'(]?[A-Z0-9])/g;
const NUMBER = /\d+(?:[.,]\d+)*/g;

export function normalizeSpace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function splitSentences(text: string): string[] {
  const source = normalizeSpace(text);
  const sentences: string[] = [];
  let start = 0;
  for (const match of source.matchAll(BOUNDARY)) {
    const end = match.index + 1;
    const candidate = source.slice(start, end);
    if (ABBREVIATION.test(candidate)) continue;
    sentences.push(candidate.trim());
    start = end;
  }
  const rest = source.slice(start).trim();
  if (rest) sentences.push(rest);
  return sentences.filter((sentence) => sentence.length > 0);
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export function numbersIn(text: string): string[] {
  return [...text.matchAll(NUMBER)].map((match) => match[0]);
}

function capitalize(text: string): string {
  return text.length === 0 ? text : text[0]!.toUpperCase() + text.slice(1);
}

function endWithPeriod(text: string): string {
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

const LEAD_INS = [
  /^in the (?:present|current) (?:research|study|paper|work|article),?\s+/i,
  /^given that [^,]{5,80},\s+/i,
  /^to address (?:these|this|such) [^,]{3,60},\s+/i,
  /^in this (paper|study|article|work|letter|note),?\s+/i,
  /^here,?\s+/i,
  /^(moreover|furthermore|additionally|in addition|finally|overall|specifically|importantly),\s+/i,
];

const TRAILING_CLAUSE =
  /,\s+(?:which|including|such as|while|whereas|as well as|in order to|thereby|leading to|especially|particularly|for example)\b.*$/i;

export function simplify(sentence: string, maxWords: number): string {
  let text = normalizeSpace(sentence)
    .replace(/\s*\[[^\]]{1,40}\]/g, "")
    .replace(/\s*\((?:[^()]{0,90})\)/g, "");
  for (const pattern of LEAD_INS) text = text.replace(pattern, "");
  text = text.trim().replace(/[,;:]$/, "");
  if (wordCount(text) > maxWords) {
    const tail = text.match(TRAILING_CLAUSE);
    if (tail?.index !== undefined && wordCount(text.slice(0, tail.index)) >= 8) text = text.slice(0, tail.index);
  }
  return endWithPeriod(capitalize(text.replace(/[.!?]$/, "")));
}

export function isSubsequence(text: string, source: string): boolean {
  const words = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9%$.\s-]/g, " ")
      .split(/\s+/)
      .map((word) => word.replace(/^[.-]+|[.-]+$/g, ""))
      .filter(Boolean);
  const wanted = words(text);
  const available = words(source);
  let position = 0;
  for (const word of wanted) {
    while (position < available.length && available[position] !== word) position += 1;
    if (position === available.length) return false;
    position += 1;
  }
  return true;
}
