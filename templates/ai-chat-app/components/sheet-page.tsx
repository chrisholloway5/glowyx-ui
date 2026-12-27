import type { ReactNode } from "react";
import { DeskBar } from "./desk-bar";

interface SheetPageProps {
  title: string;
  /** What the page is for, in a sentence. */
  intro: string;
  children: ReactNode;
}

/** A page that isn't a conversation: its title on the desk, and all else on one sheet. */
export function SheetPage({ title, intro, children }: SheetPageProps) {
  return (
    <main id="main" className="mx-auto flex w-full max-w-5xl flex-1 flex-col lg:pe-4">
      <DeskBar title={title}>
        <p className="mt-1.5 max-w-prose text-pretty">{intro}</p>
      </DeskBar>
      <div className="flex-1 rounded-t-2xl bg-background px-4 py-6 sm:px-8 sm:py-8">{children}</div>
    </main>
  );
}
