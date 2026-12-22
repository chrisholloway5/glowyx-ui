import type { ReactNode } from "react";
import { nav } from "../../content/nav";
import { Sidebar } from "../../site/sidebar";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-7xl gap-x-12 px-4 sm:px-6 md:grid-cols-[13rem_minmax(0,1fr)]">
      <aside className="border-border border-b py-3 md:border-b-0 md:py-10">
        <div className="md:sticky md:top-26">
          <Sidebar groups={nav} />
        </div>
      </aside>
      <main id="content" tabIndex={-1} className="min-w-0 py-10 outline-hidden">
        {children}
      </main>
    </div>
  );
}
