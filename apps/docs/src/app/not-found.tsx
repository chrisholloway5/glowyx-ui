import { cn } from "cn";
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

/** On a small screen with large text a button is higher rather than wider than its place. */
const WRAPS = "h-auto min-h-9 max-w-full whitespace-normal text-center py-1";

/** The page for any address that isn't there: the export's 404.html, which GitHub Pages serves. */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto grid max-w-7xl items-start gap-10 *:min-w-0 px-(--gutter) py-14 outline-none md:grid-cols-2 md:gap-12 md:py-20"
      >
        <div className="flex flex-col gap-8">
          <PageHeader title="Page not found">
            The page may have moved, or the link may be mistyped.
          </PageHeader>
          <div className="flex flex-wrap gap-3">
            <SiteLink href="/docs/components/" className={cn(buttonVariants(), WRAPS)}>
              All components
            </SiteLink>
            <SiteLink
              href="/docs/getting-started/"
              className={cn(buttonVariants({ variant: "outline" }), WRAPS)}
            >
              Getting started
            </SiteLink>
          </div>
        </div>
        <MissingAddress />
      </main>
    </>
  );
}
