import type { MetadataRoute } from "next";
import { allPages, site } from "@/content/site";

export const dynamic = "force-static";

/** Every page there is, for search engines. */
export default function sitemap(): MetadataRoute.Sitemap {
  return allPages().map(({ href }) => ({ url: new URL(href, site.url).href }));
}
