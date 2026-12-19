"use client";

import { useDepth } from "@/lib/client/depth";
import { type Depth } from "@/lib/depth";

const choices: { mode: Depth["mode"]; name: string; detail: string }[] = [
  { mode: "quick", name: "Quick", detail: "Short explanations in everyday language." },
  { mode: "standard", name: "Standard", detail: "A balance of context, methods and findings." },
  { mode: "deep", name: "Deep", detail: "More original research, methods and limitations." },
  { mode: "auto", name: "Auto", detail: "Adjust to your answers over time." },
];

export function DepthControl() {
  const { level, value, store, ready } = useDepth();
  return (
    <fieldset disabled={!ready} className="grid gap-3">
      <legend className="mb-3 text-base font-bold">Difficulty</legend>
      <div className="difficulty-options">
        {choices.map(({ mode, name }) => (
          <label key={mode}>
            <input
              className="sr-only"
              type="radio"
              name="difficulty"
              value={mode}
              checked={mode === value.mode}
              onChange={() => store.update((previous) => ({ ...previous, mode, streak: 0 }))}
            />
            {name}
          </label>
        ))}
      </div>
      <p role="status">
        {choices.find((option) => option.mode === value.mode)?.detail}
        {value.mode === "auto" && " Currently " + level + "."}
      </p>
      <p>Saved on this device. Applies to your feed, questions and videos with multiple versions.</p>
    </fieldset>
  );
}
