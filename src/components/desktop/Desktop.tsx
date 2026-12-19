import { ViewTransition } from "react";
import { Dock, type DockKey } from "./Dock";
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
      <div className="reader-frame">
        <main className="reader-screen">
          <ViewTransition enter="win-in" exit="win-out" default="none">
            <Window title={title} closeHref={closeHref}>
              {children}
            </Window>
          </ViewTransition>
        </main>
        <Dock active={active} />
      </div>
    </ToastProvider>
  );
}
