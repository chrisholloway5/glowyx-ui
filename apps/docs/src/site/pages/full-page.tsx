import type { ReactNode } from "react";

/** A block alone, at the visitor's width, as it would be in an app. */
export function FullPage({ children }: { children: ReactNode }) {
  return (
    <main id="content" tabIndex={-1} className="outline-none">
      {children}
    </main>
  );
}
