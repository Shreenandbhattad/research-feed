import Link from "next/link";

type Props = {
  title: string;
  closeHref?: string;
  children: React.ReactNode;
};

export function Window({ title, closeHref, children }: Props) {
  const home = title === "For You";
  const primary = home || title === "My account" || title === "Studio";
  return (
    <section aria-label={title} className="flex h-full min-h-0 w-full flex-col">
      {primary ? (
        <h1 className="sr-only">{title}</h1>
      ) : (
        <header className="flex items-center gap-4 border-b border-neutral-200 px-4 py-3">
          {closeHref && (
            <Link href={closeHref} className="shrink-0 text-sm font-semibold text-blue-800">
              ← Back
            </Link>
          )}
          <h1 className="truncate text-base font-bold">{title}</h1>
        </header>
      )}
      <div className={home ? "mac-body reader-home" : "mac-body reader-page"}>{children}</div>
    </section>
  );
}
