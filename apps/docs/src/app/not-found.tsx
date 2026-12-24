import { buttonVariants } from "glowyx-ui";
import type { Metadata } from "next";
import { MissingAddress } from "../site/missing-address";
import { PageHeader } from "../site/prose";
import { SiteHeader } from "../site/site-header";
import { SiteLink } from "../site/site-link";

export const metadata: Metadata = {
  title: "Page not found",
  description: "There is no page at this address.",
};

/** The page for any address that isn't there: the export's 404.html, which GitHub Pages serves. */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto grid max-w-7xl items-start gap-10 *:min-w-0 px-4 py-14 outline-none sm:px-6 md:grid-cols-2 md:gap-12 md:py-20"
      >
        <div className="flex flex-col gap-8">
          <PageHeader title="Page not found">
            The page may have moved, or the link may be mistyped.
          </PageHeader>
          <div className="flex flex-wrap gap-3">
            <SiteLink href="/docs/components/" className={buttonVariants()}>
              All components
            </SiteLink>
            <SiteLink
              href="/docs/getting-started/"
              className={buttonVariants({ variant: "outline" })}
            >
              Getting started
            </SiteLink>
          </div>
        </div>
        <div className="overflow-hidden rounded-xl border border-input border-dashed">
          <div data-empty-stage="" aria-hidden="true" className="aspect-2/1" />
          <div className="flex flex-col items-start gap-3 border-input border-t border-dashed p-5 sm:p-6">
            <h2 className="font-medium text-lg">Nothing here</h2>
            <MissingAddress />
          </div>
        </div>
      </main>
    </>
  );
}
