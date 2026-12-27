import { SkipLink } from "glowyx-ui";
import type { ReactNode } from "react";
import { SiteFooterApp } from "@/components/site-footer-app/site-footer-app";
import { SiteHeaderFocus } from "@/components/site-header-focus/site-header-focus";
import { pages } from "@/content/site";
import { SampleStrip } from "@/stand-in/strip";

/** What stands round every page before the door: the name, a way to help, and nothing to get lost in. */
export function Front({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      {/* It says that nothing here is real, and goes with the folder stand-in. */}
      <SampleStrip />
      <SiteHeaderFocus
        home={pages.start.href}
        title={null}
        className="border-stone-edge border-b bg-stone print:hidden"
      />
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooterApp theme={null} className="border-stone-edge border-t-4 bg-stone print:hidden" />
    </>
  );
}
