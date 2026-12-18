"use client";

import { usePathname, useRouter } from "next/navigation";
import { useDepth } from "@/lib/client/depth";
import { effectiveLevel, type Depth } from "@/lib/depth";
import { pilots, questionPath, withLevel } from "@/lib/pilot";

export function DepthControl() {
  const { level, value, store } = useDepth();
  const path = usePathname();
  const router = useRouter();
  const change = (mode: Depth["mode"]) => {
    const next = { ...value, mode };
    store.set(next);
    const [, area, slug, step] = path.split("/");
    if (area === "q" && slug?.startsWith("studio-") && step) {
      const nextLevel = effectiveLevel(next);
      const prefix = nextLevel === "standard" ? "" : nextLevel;
      const key = step.endsWith("call") ? prefix + "call" :
        /[01]$/.test(step) ? nextLevel + step.slice(-1) : prefix || "start";
      router.replace("/q/" + slug + "/" + key);
      return;
    }
    const base = pilots.find((p) => p.slug === slug);
    if (area !== "q" || !base || !step) return;
    const pilot = withLevel(base, effectiveLevel(next));
    const dest = step.endsWith("call")
      ? pilot.call
      : ["quick", "standard", "start", "deep"].includes(step)
        ? pilot.start
        : (pilot.branches.find((q) => q.key === step) ?? pilot.branches[0]);
    router.replace(questionPath(pilot, dest));
  };
  return (
    <label className="depth-control" title="Reading depth and question difficulty">
      <span aria-hidden className="depth-meter">
        {[0, 1, 2].map((n) => (
          <i
            key={n}
            style={{
              height: 5 + 4 * n,
              background: n <= (level === "quick" ? 0 : level === "standard" ? 1 : 2) ? "#1652a4" : "#c9cad0",
            }}
          />
        ))}
      </span>
      <select aria-label="Difficulty" value={value.mode} onChange={(e) => change(e.target.value as Depth["mode"])}>
        <option value="auto">Auto · {level}</option>
        <option value="quick">Quick</option>
        <option value="standard">Standard</option>
        <option value="deep">Deep</option>
      </select>
    </label>
  );
}
