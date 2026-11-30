import { ViewTransition } from "react";
import { Dock, type DockKey } from "./Dock";
import { MenuBar } from "./MenuBar";
import { ToastProvider } from "./Toast";
import { Wallpaper } from "./Wallpaper";
import { Window } from "./Window";

type Props = {
  title: string;
  active: DockKey;
  closeHref?: string;
  children: React.ReactNode;
};

export function Desktop({ title, active, closeHref, children }: Props) {
  return (
    <ToastProvider>
      <Wallpaper />
      <MenuBar />
      <main className="fixed inset-x-0 top-[26px] bottom-[calc(84px+env(safe-area-inset-bottom))] flex justify-center px-2 pt-3 pb-1 sm:px-6 sm:pt-5">
        <ViewTransition enter="win-in" exit="win-out" default="none">
          <Window title={title} closeHref={closeHref}>
            {children}
          </Window>
        </ViewTransition>
      </main>
      <Dock active={active} />
    </ToastProvider>
  );
}
