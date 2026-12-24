import type { ReactNode } from "react";
import { DocsSidebar } from "../../site/docs-sidebar";
import { PageNav } from "../../site/page-nav";
import { SiteHeader } from "../../site/site-header";

export default function DocsLayout({ children }: { children: ReactNode }) {
  // No element round both: a sticky header lets go at the end of whatever holds it.
  return (
    <>
      <SiteHeader />
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-x-12 px-4 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        {/* Below 1024 px the header's menu has the same links. */}
        <aside data-docs-aside="" className="py-8 max-lg:hidden print:hidden">
          <DocsSidebar />
        </aside>
        <main id="content" tabIndex={-1} className="wrap-break-word min-w-0 py-10 outline-none">
          {children}
          <PageNav />
        </main>
      </div>
    </>
  );
}
