export function SkeletonLines({ lines = 3 }: { lines?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} className="skeleton block h-3.5 border border-black/10" style={{ width: `${92 - ((index * 17) % 40)}%` }} />
      ))}
    </div>
  );
}

export function SkeletonRows({ rows = 3 }: { rows?: number }) {
  return (
    <ul aria-hidden="true" className="flex flex-col gap-4">
      {Array.from({ length: rows }, (_, index) => (
        <li key={index} className="flex gap-3">
          <span className="skeleton block size-9 flex-none border-2 border-black/15" />
          <span className="flex flex-1 flex-col gap-2 pt-1">
            <span className="skeleton block h-3 w-1/3 border border-black/10" />
            <span className="skeleton block h-3 w-11/12 border border-black/10" />
            <span className="skeleton block h-3 w-2/3 border border-black/10" />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-label={label}>
      <SkeletonRows rows={2} />
    </div>
  );
}
