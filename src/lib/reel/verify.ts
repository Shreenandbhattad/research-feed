import { isSubsequence, normalizeSpace, numbersIn } from "./text";
import type { ReelScript, Scene } from "./types";

export type SceneIssue = { index: number; reason: string };

function sceneTexts(scene: Scene): string[] {
  if (scene.kind === "method") return scene.steps;
  if (scene.kind === "result" && scene.figure) return [scene.text, scene.figure.value];
  return [scene.text];
}

export function checkScene(scene: Scene, source: string, strict: boolean): string | null {
  const text = normalizeSpace(source);
  const evidence = normalizeSpace(scene.evidence);
  if (evidence.length === 0 || !text.includes(evidence)) return "evidence is not quoted from the source";
  const allowed = new Set(numbersIn(evidence).flatMap((number) => [number, ...number.split(",")]));
  for (const part of sceneTexts(scene)) {
    for (const number of numbersIn(part)) {
      if (!allowed.has(number)) return `number ${number} does not appear in its evidence`;
    }
    if (strict && !isSubsequence(part, evidence)) return "text is not taken from its evidence";
  }
  if (scene.kind === "result" && scene.figure && !evidence.includes(scene.figure.value)) {
    return "figure is not in its evidence";
  }
  return null;
}

export function verifyReel(script: ReelScript, source: string): { script: ReelScript | null; issues: SceneIssue[] } {
  const strict = script.generator === "rules";
  const issues: SceneIssue[] = [];
  const scenes = script.scenes.filter((scene, index) => {
    const reason = checkScene(scene, source, strict);
    if (reason) issues.push({ index, reason });
    return reason === null;
  });
  return { script: scenes.length >= 2 ? { ...script, scenes } : null, issues };
}
