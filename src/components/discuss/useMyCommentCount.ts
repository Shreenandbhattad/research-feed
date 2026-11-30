"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/client/auth";
import { countMyComments } from "@/lib/client/discuss";

export function useMyCommentCount(): number | null {
  const { status, account } = useAuth();
  const me = status === "signed-in" ? (account?.id ?? null) : null;
  const [count, setCount] = useState<{ me: string; value: number | null } | null>(null);
  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    countMyComments(me).then((value) => {
      if (!cancelled) setCount({ me, value });
    });
    return () => {
      cancelled = true;
    };
  }, [me]);
  return me && count?.me === me ? count.value : null;
}
