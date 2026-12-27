import type { ReactNode } from "react";
import { AnnouncementLine } from "@/components/announcement-line/announcement-line";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { TillSlip } from "./till-slip";

/** What stands around every page but the till, where nothing shall lead away. */
export function ShopFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <AnnouncementLine className="site-line" />
      <SiteHeader />
      {/* It stands in the corner below. With the Tab key it comes after the header, where the basket is too. */}
      <TillSlip />
      {/* As tall as the window at least: a page that fills up in the browser then doesn't push the footer around. */}
      <main id="main" className="min-h-svh flex-1 print:min-h-0">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
