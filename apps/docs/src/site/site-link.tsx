import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";

export type SiteLinkProps = Omit<ComponentPropsWithoutRef<typeof Link>, "prefetch">;

/**
 * A link inside the site, and the only file here that knows Next.js's. It fetches nothing before it
 * is followed: with hundreds of links on a page, each would bring a page that nobody asked for.
 */
export function SiteLink(props: SiteLinkProps) {
  return <Link {...props} prefetch={false} />;
}
