"use client";

import { useState } from "react";
import { KIND_INFO, KINDS, type Kind } from "@/lib/discuss/kinds";

type Props = {
  onSubmit: (body: string, kind: Kind) => Promise<string | null>;
  onCancel?: () => void;
  initialBody?: string;
  initialKind?: Kind;
  submitLabel?: string;
  autoFocus?: boolean;
  compact?: boolean;
};

const MAX = 10000;

export function Composer({ onSubmit, onCancel, initialBody = "", initialKind = "comment", submitLabel = "Post", autoFocus, compact }: Props) {
  const [body, setBody] = useState(initialBody);
  const [kind, setKind] = useState<Kind>(initialKind);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!body.trim()) {
      setError("Write something first.");
      return;
    }
    setBusy(true);
    setError(null);
    const problem = await onSubmit(body.trim(), kind);
    setBusy(false);
    if (problem) {
      setError(problem);
      return;
    }
    setBody("");
    setKind("comment");
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
      <div role="radiogroup" aria-label="Label" className="flex flex-wrap gap-1.5">
        {KINDS.map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={kind === value}
            onClick={() => setKind(value)}
            className={`border-2 border-black px-2 py-0.5 font-pixel text-[12px] font-bold ${
              kind === value ? `${KIND_INFO[value].chip} shadow-[2px_2px_0_#000]` : "bg-[#eee] text-[#555]"
            }`}
          >
            {KIND_INFO[value].label}
          </button>
        ))}
      </div>
      {!compact && <p className="text-[12px] text-mute">{KIND_INFO[kind].hint}</p>}
      <textarea
        value={body}
        maxLength={MAX}
        rows={compact ? 3 : 4}
        autoFocus={autoFocus}
        onChange={(event) => setBody(event.target.value)}
        placeholder={kind === "comment" ? "What do you think?" : KIND_INFO[kind].hint}
        aria-label="Comment"
        className="mac-input min-h-[80px] resize-y text-[15px]"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={busy || !body.trim()} className="mac-btn mac-btn-default">
          {busy ? "Posting..." : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="mac-btn">
            Cancel
          </button>
        )}
        <span className="ml-auto text-[11px] text-mute">Links, &gt; quotes and `code` work</span>
      </div>
      {error && (
        <p role="alert" className="text-[13px] font-semibold text-mac-red">
          {error}
        </p>
      )}
    </form>
  );
}
