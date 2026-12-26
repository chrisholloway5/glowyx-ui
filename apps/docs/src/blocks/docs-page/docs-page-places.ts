import type { DocsTreeGroup, DocsTreePage } from "./docs-page-data";

export interface DocsPageLink {
  title: string;
  href: string;
  /** The group it is in, where another one begins. */
  section?: string;
}

interface Found extends DocsPageLink {
  section: string;
  /** The pages it is under. */
  above: readonly DocsPageLink[];
}

/** An address without what may differ: the end's stroke, a question, a place on the page. */
export const plainPath = (path: string) =>
  path.replace(/[?#].*$/, "").replace(/(?<=.)\/+$/, "") || "/";

const inOrder = (
  pages: readonly DocsTreePage[],
  section: string,
  above: readonly DocsPageLink[] = [],
): Found[] =>
  pages.flatMap(({ title, href, pages: under = [] }) => [
    { title, href, section, above },
    ...inOrder(under, section, [...above, { title, href }]),
  ]);

/** All pages in the order in which people read them. */
export const pagesIn = (tree: readonly DocsTreeGroup[]) =>
  tree.flatMap(({ title, pages }) => inOrder(pages, title));

/** Where a page is in the list: its group, the pages it is under, and the pages before and after it. */
export function placeInTree(tree: readonly DocsTreeGroup[], path: string) {
  const all = pagesIn(tree);
  const at = all.findIndex(({ href }) => plainPath(href) === plainPath(path));
  const own = all[at];
  const linkTo = (page: Found | undefined): DocsPageLink | null =>
    page
      ? {
          title: page.title,
          href: page.href,
          ...(page.section && page.section !== own?.section ? { section: page.section } : {}),
        }
      : null;
  return {
    section: own?.section,
    above: own?.above ?? [],
    previous: own ? linkTo(all[at - 1]) : null,
    next: own ? linkTo(all[at + 1]) : null,
  };
}
