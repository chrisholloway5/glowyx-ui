"use client";

import { DocsHomePage, type DocsHomePageProps } from "../blocks/docs-home-page/docs-home-page";
import { SiteFooterDocs } from "../blocks/site-footer-docs/site-footer-docs";
import { SiteHeaderDocs } from "../blocks/site-header-docs/site-header-docs";

/** The page as a site has it: between the header and the footer of the documentation. */
export default function Page(props: DocsHomePageProps) {
  return (
    <>
      <SiteHeaderDocs path="/docs" results="/search" />
      {/* The docs have a `main` round it already. */}
      <DocsHomePage inMain results="/search" {...props} />
      <SiteFooterDocs
        path="/docs"
        previous={null}
        next={null}
        question={false}
        width="xl"
        edit={null}
        changed={null}
      />
    </>
  );
}
