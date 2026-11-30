const STOP = new Set(
  (
    "the and for are but not you all any can had her was one our out has him his how its may new now old see two who boy did " +
    "does done also than that this with from they them then there these those their what when where which while will would " +
    "have been were being into over under about above below between both each few more most other some such only own same " +
    "very just should could might must shall upon via per using use used based paper study studies result results show shows " +
    "shown found find finds propose proposed present presents presented approach method methods work works article research " +
    "however therefore thus within without across among whether because since during after before again further once here " +
    "well much many make makes made like likely often several various different including include included provide provides"
  ).split(" "),
);

function stem(word: string): string {
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith("es")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  if (word.length > 5 && word.endsWith("ed")) return word.slice(0, -2);
  return word;
}

export function tokens(text: string): string[] {
  const out: string[] = [];
  const cleaned = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "");
  for (const word of cleaned.split(/[^a-z0-9]+/)) {
    if (word.length < 3 || word.length > 24 || STOP.has(word) || /^\d+$/.test(word)) continue;
    out.push(stem(word));
  }
  return out;
}

export function termWeights(title: string, summary: string, limit = 40): Map<string, number> {
  const counts = new Map<string, number>();
  for (const term of tokens(title)) counts.set(term, (counts.get(term) ?? 0) + 2);
  for (const term of tokens(summary)) counts.set(term, (counts.get(term) ?? 0) + 1);
  const weights = [...counts].map(([term, count]) => [term, 1 + Math.log(count)] as const);
  weights.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  return new Map(weights.slice(0, limit));
}

export function unit(vector: Map<string, number>): Map<string, number> {
  let sum = 0;
  for (const value of vector.values()) sum += value * value;
  const norm = Math.sqrt(sum) || 1;
  const out = new Map<string, number>();
  for (const [term, value] of vector) out.set(term, value / norm);
  return out;
}

export function cosine(a: Map<string, number>, b: Map<string, number>): number {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [term, value] of small) {
    const other = large.get(term);
    if (other !== undefined) dot += value * other;
  }
  return dot;
}
