import type { Metadata } from "next";
import { PageHeader, TextLink } from "../site/prose";
import { SiteHeader } from "../site/site-header";

export const metadata: Metadata = { title: "Page not found" };

/** The page for any address that isn't there: the export's 404.html, which GitHub Pages serves. */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-20 outline-none sm:px-6"
      >
        <PageHeader title="Page not found">
          There is nothing at this address. The page may have moved, or the link may have a mistake
          in it.
        </PageHeader>
        <ul className="flex flex-wrap gap-x-6 gap-y-3 font-medium">
          <li>
            <TextLink href="/docs/getting-started/">Getting started</TextLink>
          </li>
          <li>
            <TextLink href="/docs/components/">All components</TextLink>
          </li>
        </ul>
      </main>
    </>
  );
}
