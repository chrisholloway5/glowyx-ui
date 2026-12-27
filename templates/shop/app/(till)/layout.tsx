import type { ReactNode } from "react";
import { SiteFooterSimple } from "@/components/site-footer-simple/site-footer-simple";

/** The till is quiet: its own head has the way back to the basket, and below it stands only what has to. */
export default function TillLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooterSimple className="print:hidden" />
    </>
  );
}
