import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { FEED } from "../content/changelog.ts";
import type { PageItem } from "../content/item.ts";
import { hasPage, itemHref } from "../content/kinds.ts";
import { allPages, type SitePage } from "../content/pages.ts";
import { repoRoot } from "../content/repo.ts";
import { SHARES, SITE_SHARE, shareSize } from "../content/share.ts";
import { SITE_URL, verification } from "../content/site.ts";
import { hasTwin, twinUrl } from "../content/twins.ts";
import { items } from "../lists/items.ts";

let byPath: ReadonlyMap<string, SitePage> | undefined;
let pieces: ReadonlyMap<string, PageItem> | undefined;

/** Every page by its address. */
export function pagesByPath(): ReadonlyMap<string, SitePage> {
  byPath ??= new Map(allPages(items).map((page) => [page.path, page]));
  return byPath;
}

/** The page at an address. One that isn't in content/pages.ts stops the build. */
export function pageAt(path: string): SitePage {
  const page = pagesByPath().get(path);
  if (!page) throw new Error(`No page "${path}" in apps/docs/src/content/pages.ts`);
  return page;
}

/** The piece whose own page stands at an address. */
export function pieceAt(path: string): PageItem | undefined {
  pieces ??= new Map(items.filter(hasPage).map((item) => [itemHref(item), item]));
  return pieces.get(path);
}

/** The image that a link to the page shows: a piece's own where scripts/docs/share.ts made one. */
export function shareImage(path: string): string {
  const piece = pieceAt(path);
  const own = `${SHARES}/${piece?.id}.jpg`;
  const there = piece && existsSync(join(repoRoot(), "apps", "docs", "public", own));
  return `${SITE_URL}${there ? `/${own}` : SITE_SHARE}`;
}

function sharing({ path, title, searchTitle, description }: SitePage) {
  const url = shareImage(path);
  // On the shared one stand the name and the pictures of the library, whatever the page is about.
  const alt = url.endsWith(SITE_SHARE) ? "Glowyx UI" : `${title}: ${description}`;
  return {
    openGraph: {
      type: "website" as const,
      siteName: "Glowyx UI",
      title: searchTitle,
      description,
      images: [{ url, ...shareSize, alt, type: "image/jpeg" }],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: searchTitle,
      description,
      images: [{ url, alt }],
    },
  };
}

/** What the browser's tab, search engines and shared links show of a page. */
export function pageMetadata(path: string): Metadata {
  const page = pageAt(path);
  const url = `${SITE_URL}${path}`;
  const { openGraph, twitter } = sharing(page);
  const { google, bing } = verification;
  return {
    // The front page has the site's name in its title already.
    title: path === "/" ? { absolute: page.searchTitle } : page.searchTitle,
    description: page.description,
    alternates: {
      canonical: url,
      types: {
        ...(hasTwin(page) && { "text/markdown": twinUrl(path) }),
        // Where a feed reader looks when somebody gives it the address of the site.
        ...((path === "/" || page.group === "changelog") && {
          "application/atom+xml": [{ url: `${SITE_URL}${FEED}`, title: "New versions" }],
        }),
      },
    },
    openGraph: { ...openGraph, url },
    twitter,
    ...(path === "/" &&
      (google || bing) && {
        verification: {
          ...(google && { google }),
          ...(bing && { other: { "msvalidate.01": bing } }),
        },
      }),
  };
}

/** For a section where it stands alone, which search engines leave out: its docs page is the one to find. */
export function fullPageMetadata(path: string): Metadata {
  const page = pageAt(path);
  return {
    title: `${page.title}, full page`,
    description: page.description,
    robots: { index: false },
    ...sharing(page),
  };
}
