"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

const ToastContext = createContext<(message: string) => void>(() => undefined);

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  const notify = useCallback((message: string) => {
    setToast((current) => ({ id: (current?.id ?? 0) + 1, message }));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={notify}>
      {children}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className="mac-win fixed top-10 left-1/2 z-[70] w-[min(340px,calc(100vw-24px))] -translate-x-1/2 !flex-row items-center gap-3 !p-3 outline-2 -outline-offset-[6px] outline-white"
        >
          <span className="grid size-8 flex-none place-items-center border-2 border-black bg-mac-yellow font-pixel text-lg font-bold shadow-[2px_2px_0_#000]">
            i
          </span>
          <p className="text-[13px] font-medium">{toast.message}</p>
        </div>
      )}
    </ToastContext>
  );
}
