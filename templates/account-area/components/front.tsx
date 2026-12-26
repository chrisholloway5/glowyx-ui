import { SkipLink } from "glowyx-ui";
import type { ReactNode } from "react";
import { pages, site } from "@/content/site";
import { Brand } from "./brand";
import { SiteFooterApp } from "./site-footer-app/site-footer-app";
import { SiteHeaderFocus } from "./site-header-focus/site-header-focus";

/** What stands round every page before the door: the name, a way to help, and nothing to get lost in. */
export function Front({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <SiteHeaderFocus
        brand={<Brand />}
        home={pages.start.href}
        steps={[]}
        title={null}
        help={{ label: pages.help.title, detail: "Get help", href: pages.help.href }}
        leave={null}
        className="border-stone-edge border-b bg-stone print:hidden"
      />
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooterApp
        statusHref={null}
        version=""
        region=""
        links={[
          { label: pages.terms.title, href: pages.terms.href },
          { label: pages.privacy.title, href: pages.privacy.href },
          { label: site.email, href: `mailto:${site.email}` },
        ]}
        theme={null}
        className="border-stone-edge border-t-4 bg-stone print:hidden"
      />
    </>
  );
}
