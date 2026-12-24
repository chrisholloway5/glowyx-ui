import type { ReactNode } from "react";
import { MadeUpLinks } from "../made-up-links";
import { SiteHeader } from "../site-header";

/** A block alone, at the visitor's width, as it would be in an app. */
export function FullPage({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <MadeUpLinks as="main" id="content" tabIndex={-1} className="outline-none">
        {children}
      </MadeUpLinks>
    </>
  );
}
