import type { Metadata } from "next";
import { withBasePath } from "./base-path";
import { pageAt, pageMetadata } from "./page-metadata";
import { PageHeader, TextLink } from "./prose";

/** For an address that only leads on: search engines count it as the page it leads to. */
export function movedMetadata(to: string): Metadata {
  const { title, description, alternates } = pageMetadata(to);
  return { title, description, alternates: { canonical: alternates?.canonical } };
}

/**
 * The page at an address that something has left. It leads on without script, which the `redirect()` of
 * Next.js doesn't in a static export. Next.js knows nothing of the tag either, so the base path is ours to add.
 */
export function Moved({ to }: { to: string }) {
  const { title } = pageAt(to);
  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=${withBasePath(to)}`} />
      <PageHeader title={title}>
        This page is at <TextLink href={to}>{title}</TextLink>.
      </PageHeader>
    </>
  );
}
