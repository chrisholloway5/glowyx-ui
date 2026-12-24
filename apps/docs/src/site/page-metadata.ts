import type { Metadata } from "next";
import { allPages, type SitePage } from "../content/pages.ts";
import { SITE_URL } from "../content/site.ts";
import { items } from "../lists/items.ts";

let byPath: ReadonlyMap<string, SitePage> | undefined;

/** The page at an address. One that isn't in content/pages.ts stops the build. */
export function pageAt(path: string): SitePage {
  byPath ??= new Map(allPages(items).map((page) => [page.path, page]));
  const page = byPath.get(path);
  if (!page) throw new Error(`No page "${path}" in apps/docs/src/content/pages.ts`);
  return page;
}

/** What the browser's tab, search engines and shared links show of a page. */
export function pageMetadata(path: string): Metadata {
  const { searchTitle, description } = pageAt(path);
  const url = `${SITE_URL}${path}`;
  return {
    // The front page has the site's name in its title already.
    title: path === "/" ? { absolute: searchTitle } : searchTitle,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: "Glowyx UI", title: searchTitle, description, url },
    twitter: { card: "summary", title: searchTitle, description },
  };
}

/** For a template where it stands alone, which search engines leave out: its docs page is the one to find. */
export function fullPageMetadata(path: string): Metadata {
  const { title, description } = pageAt(path);
  return { title: `${title}, full page`, description, robots: { index: false } };
}
