"use client";

import { useRouterLinks } from "glowyx-ui";
import { useRouter } from "next/navigation";

/**
 * Opens the site's own links without loading the page anew. They stay plain links, for a page without scripts.
 *
 * No page is fetched ahead: Next.js 16.5 draws nothing where a page should be if its prefetch breaks off after
 * the click, as it does on a weak connection. Hand over the whole router once that is mended there.
 */
export function RouterLinks() {
  const { push } = useRouter();
  useRouterLinks({ push }, { base: process.env.NEXT_PUBLIC_BASE_PATH });
  return null;
}
