import type { ReactNode } from "react";
import { SiteHeader } from "../site-header";

/** A block alone, at the visitor's width, as it would be in an app. */
export function FullPage({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="content" tabIndex={-1} className="outline-none">
        {children}
      </main>
    </>
  );
}
