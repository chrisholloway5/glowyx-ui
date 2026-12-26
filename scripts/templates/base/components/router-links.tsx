"use client";

import { useRouterLinks } from "glowyx-ui";
import { useRouter } from "next/navigation";

/** Opens the site's own links without loading the page anew. They stay plain links, for a page without scripts. */
export function RouterLinks() {
  useRouterLinks(useRouter(), { base: process.env.NEXT_PUBLIC_BASE_PATH });
  return null;
}
