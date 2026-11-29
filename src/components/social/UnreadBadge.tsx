"use client";

import { useUnreadShares } from "@/lib/client/social";

export function UnreadBadge() {
  const unread = useUnreadShares();
  if (unread === 0) return null;
  return (
    <span className="absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full border-2 border-black bg-mac-red px-1 font-pixel text-[11px] leading-4 font-bold text-white">
      <span className="sr-only">New shares: </span>
      {unread > 9 ? "9+" : unread}
    </span>
  );
}
