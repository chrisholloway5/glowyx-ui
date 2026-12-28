import { MissingAddress } from "./missing-address";
import { PageHeader } from "./prose";
import { SiteLink } from "./site-link";

export function MissingPageView() {
  return (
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
          <SiteLink href="/docs/components/" className="look-door">
            All components
          </SiteLink>
          <SiteLink href="/docs/getting-started/" className="look-other-door">
            Getting started
          </SiteLink>
        </div>
      </div>
      <MissingAddress />
    </main>
  );
}
