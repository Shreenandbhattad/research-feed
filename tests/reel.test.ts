import { describe, expect, it } from "vitest";
import { extractFigure, rulesReel } from "@/lib/reel/rules";
import { isSubsequence, simplify, splitSentences } from "@/lib/reel/text";
import type { ReelScript } from "@/lib/reel/types";
import { verifyReel } from "@/lib/reel/verify";

const ABSTRACT = [
  "We study how firm-level carbon emissions affect bank lending in a sample of global firms.",
  "We exploit bank-level climate commitments as shocks to lending relationships, using prior credit exposures to identify supply effects.",
  "We find that affected firms reduce debt by 12% but show no reduction in future emissions.",
  "However, the sample covers only syndicated loans.",
  "These findings suggest climate commitments shift lending without cutting emissions.",
].join(" ");

describe("text helpers", () => {
  it("splits sentences without breaking abbreviations or decimals", () => {
    expect(splitSentences("Smith et al. show gains of 0.959 points. Then results follow. E.g. this.")).toEqual([
      "Smith et al. show gains of 0.959 points.",
      "Then results follow.",
      "E.g. this.",
    ]);
  });

  it("drops citations, asides and lead-ins and trims trailing side clauses only", () => {
    expect(simplify("In this paper, we test markets (see appendix) [12].", 30)).toBe("We test markets.");
    const long =
      "Affected firms cut debt and investment across many markets and many years in the sample, which suggests large frictions in lending.";
    expect(simplify(long, 10)).toBe("Affected firms cut debt and investment across many markets and many years in the sample.");
    const noSideClause = "If similar results hold elsewhere, the total population and its effect on the forest should be re-evaluated.";
    expect(simplify(noSideClause, 5)).toBe(noSideClause);
  });

  it("checks that text only drops words from its source", () => {
    expect(isSubsequence("Firms reduce debt.", "Affected firms reduce debt by 12%.")).toBe(true);
    expect(isSubsequence("Firms increase debt.", "Affected firms reduce debt by 12%.")).toBe(false);
  });
});

describe("rulesReel", () => {
  it("builds question, method, result, caveat and takeaway scenes from an abstract", () => {
    const reel = rulesReel(ABSTRACT);
    expect(reel?.generator).toBe("rules");
    expect(reel?.scenes.map((scene) => scene.kind)).toEqual(["question", "method", "result", "caveat", "takeaway"]);
    const result = reel?.scenes.find((scene) => scene.kind === "result");
    expect(result).toMatchObject({ figure: { value: "12%" } });
  });

  it("returns null when the abstract is too short", () => {
    expect(rulesReel("Short abstract.")).toBeNull();
    expect(rulesReel("")).toBeNull();
  });

  it("produces scripts that pass verification", () => {
    const reel = rulesReel(ABSTRACT)!;
    expect(verifyReel(reel, ABSTRACT)).toEqual({ script: reel, issues: [] });
  });
});

describe("extractFigure", () => {
  it("keeps signs, ranges and multipliers whole", () => {
    expect(extractFigure("The margin moves from −0.253 at G0 to +0.159 at G2.")?.value).toBe("−0.253");
    expect(extractFigure("This reduces exposures to 0.5%–2% overall.")?.value).toBe("0.5%–2%");
    expect(extractFigure("It needs 2.10× fewer context tokens.")?.value).toBe("2.10×");
    expect(extractFigure("Policies began in 1920 across the colony.")).toBeNull();
  });
});

describe("verifyReel", () => {
  const source = "We find that firms cut debt by 12%. These results suggest real effects.";

  it("drops scenes whose evidence is not in the source or whose numbers are invented", () => {
    const script: ReelScript = {
      generator: "claude",
      scenes: [
        { kind: "result", text: "Firms cut debt by 12%.", figure: { value: "12%", label: "less debt" }, evidence: "We find that firms cut debt by 12%." },
        { kind: "result", text: "Firms cut debt by 40%.", figure: null, evidence: "We find that firms cut debt by 12%." },
        { kind: "takeaway", text: "Debt matters.", evidence: "A sentence that is not in the abstract." },
        { kind: "takeaway", text: "There are real effects.", evidence: "These results suggest real effects." },
      ],
    };
    const { script: kept, issues } = verifyReel(script, source);
    expect(kept?.scenes).toHaveLength(2);
    expect(issues.map((issue) => issue.index)).toEqual([1, 2]);
  });

  it("allows paraphrase for Claude scripts but not for rule scripts", () => {
    const scene = { kind: "takeaway" as const, text: "Debt cuts have real effects.", evidence: "These results suggest real effects." };
    const base = { kind: "result" as const, text: "Firms cut debt by 12%.", figure: null, evidence: "We find that firms cut debt by 12%." };
    expect(verifyReel({ generator: "claude", scenes: [base, scene] }, source).issues).toEqual([]);
    expect(verifyReel({ generator: "rules", scenes: [base, scene] }, source).issues).toHaveLength(1);
  });

  it("returns no script when fewer than two scenes survive", () => {
    const script: ReelScript = {
      generator: "rules",
      scenes: [{ kind: "takeaway", text: "Invented.", evidence: "Not in the source at all." }],
    };
    expect(verifyReel(script, source).script).toBeNull();
  });
});
