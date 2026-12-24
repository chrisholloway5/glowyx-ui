/** A page of the docs: its address after /docs/, and its title. */
export type NavPage = readonly [path: string, title: string];

export interface NavCategory {
  id: string;
  title: string;
  pages: readonly NavPage[];
}

/** The address of a page of the docs. */
export const docsHref = (path: string) => `/docs/${path}`;

const isAt = (pathname: string) => {
  // The host answers without the slash too.
  const at = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return ([path]: NavPage) => docsHref(path) === at;
};

/** The category with the page at `pathname`, if it is a piece's page. */
export function categoryAt(nav: readonly NavCategory[], pathname: string): string | undefined {
  return nav.find(({ pages }) => pages.some(isAt(pathname)))?.id;
}

/** The pages before and after the one at `pathname`, among the guides or within its category. */
export function neighbours(
  guides: readonly NavPage[],
  nav: readonly NavCategory[],
  pathname: string,
): { previous?: NavPage; next?: NavPage } {
  const lists = [guides, ...nav.map(({ pages }) => pages)];
  for (const list of lists) {
    const at = list.findIndex(isAt(pathname));
    if (at >= 0) return { previous: list[at - 1], next: list[at + 1] };
  }
  return {};
}
