/** A page of the docs: its address after /docs/, and its title. */
export type NavPage = readonly [path: string, title: string];

/** A page that holds all pieces of a kind, with their number. */
export type NavDoor = readonly [path: string, title: string, count: number];

export interface NavCategory {
  id: string;
  title: string;
  /** The page with all of them, and what its link says: "All 95 charts". */
  all: NavPage;
  pages: readonly NavPage[];
}

/** The address of a page of the docs. */
export const docsHref = (path: string) => `/docs/${path}`;

// The host answers without the slash too.
const ended = (pathname: string) => (pathname.endsWith("/") ? pathname : `${pathname}/`);

const isAt = (pathname: string) => {
  const at = ended(pathname);
  return ([path]: readonly [path: string, ...rest: unknown[]]) => docsHref(path) === at;
};

/** Whether a page of the docs is the one at `pathname`. */
export const isCurrent = (page: NavPage | NavDoor, pathname: string): boolean =>
  isAt(pathname)(page);

/** The category that has the page at `pathname`: a piece's, or the one with all its pieces. */
export function categoryAt(nav: readonly NavCategory[], pathname: string): string | undefined {
  const here = isAt(pathname);
  return nav.find(({ all, pages }) => here(all) || pages.some(here))?.id;
}

/**
 * The pages before and after the one at `pathname`: among the guides, within its category, or among
 * the pages that hold a category each.
 */
export function neighbours(
  guides: readonly NavPage[],
  nav: readonly NavCategory[],
  pathname: string,
): { previous?: NavPage; next?: NavPage } {
  const overviews = nav.map(({ all, title }): NavPage => [all[0], title]);
  for (const list of [guides, overviews, ...nav.map(({ pages }) => pages)]) {
    const at = list.findIndex(isAt(pathname));
    if (at >= 0) return { previous: list[at - 1], next: list[at + 1] };
  }
  return {};
}

/** A link of the header, and the start of every address it stands for. */
export interface MainLink {
  href: string;
  title: string;
  under: readonly string[];
}

/** The link of the header that the page at `pathname` belongs to: the one that says most about it. */
export function mainLinkAt(links: readonly MainLink[], pathname: string): string | undefined {
  const at = ended(pathname);
  const fits = links.flatMap(({ href, under }) =>
    under.filter((start) => at.startsWith(start)).map(({ length }) => ({ href, length })),
  );
  return fits.sort((a, b) => b.length - a.length)[0]?.href;
}
