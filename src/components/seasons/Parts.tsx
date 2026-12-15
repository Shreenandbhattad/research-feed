import { KIND_LABELS, tidyQuote, type EdgeKind } from "@/lib/seasons";

export function KindChip({ kind }: { kind: EdgeKind }) {
  return (
    <span className="inline-block border-2 border-black bg-[#7a1e1e] px-2 py-0.5 text-[11px] font-bold tracking-[0.12em] text-white uppercase">
      {KIND_LABELS[kind]}
    </span>
  );
}

export function CheckedBadge({ text = "Checked against the cited source" }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.1em] text-[#7a1e1e] uppercase">
      <span aria-hidden="true" className="grid size-4 place-items-center rounded-full bg-[#7a1e1e] text-[10px] text-white">
        ✓
      </span>
      {text}
    </span>
  );
}

export function Quote({ text, cite }: { text: string; cite: string }) {
  return (
    <figure className="flex flex-col gap-2">
      <blockquote className="border-l-4 border-[#7a1e1e] pl-3 font-serif text-[17px] leading-relaxed text-black">
        “{tidyQuote(text)}”
      </blockquote>
      <figcaption className="pl-4 text-[12px] text-mute">{cite}</figcaption>
    </figure>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-bold tracking-[0.18em] text-mute uppercase">{children}</p>;
}
