import Link from "next/link";

type Props = {
  sandbox: boolean;
  className?: string;
};

export function ModeSwitch({ sandbox, className = "" }: Props) {
  return (
    <Link
      href={sandbox ? "/reels" : "/reels?mode=sandbox"}
      replace
      role="switch"
      aria-checked={sandbox}
      aria-label="Show sandbox reels"
      className={`pointer-events-auto flex items-center gap-1.5 font-pixel text-[14px] font-bold text-black ${className}`}
    >
      <span className="grid size-[18px] place-items-center border-2 border-black bg-white shadow-[1px_1px_0_#000]">
        {sandbox && (
          <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
            <path d="m1.5 1.5 9 9m0-9-9 9" stroke="#000" strokeWidth="2" fill="none" />
          </svg>
        )}
      </span>
      Sandbox
    </Link>
  );
}
