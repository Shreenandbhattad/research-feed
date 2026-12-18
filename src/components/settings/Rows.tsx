import Link from "next/link";
import { ChevronIcon } from "../icons";

export type Row = { label: string; detail?: React.ReactNode; href: string; external?: boolean };

export function Rows({ rows }: { rows: Row[] }) {
  return (
    <ul className="divide-y-2 divide-dotted divide-black border-2 border-black">
      {rows.map((row) => {
        const body = (
          <>
            <span className="min-w-0 flex-1 text-[15px] font-semibold">{row.label}</span>
            {row.detail !== undefined && <span className="flex-none text-[13px] text-mute group-hover:text-white/70">{row.detail}</span>}
            <ChevronIcon size={16} className="flex-none" />
          </>
        );
        const className = "group flex items-center gap-3 bg-white px-3 py-2.5 hover:bg-black hover:text-white";
        return (
          <li key={row.label}>
            {row.external ? (
              <a href={row.href} target="_blank" rel="noopener noreferrer" className={className}>
                {body}
              </a>
            ) : (
              <Link href={row.href} className={className}>
                {body}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
