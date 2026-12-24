/** A page of the docs: its address after /docs/, and its title. */
export type NavPage = readonly [path: string, title: string];

export interface NavCategory {
  id: string;
  title: string;
  pages: readonly NavPage[];
}

/** The address of a page of the docs. */
export const docsHref = (path: string) => `/docs/${path}`;

/** The category with the page at `pathname`, if it is a piece's page. */
export function categoryAt(nav: readonly NavCategory[], pathname: string): string | undefined {
  return nav.find(({ pages }) => pages.some(([path]) => docsHref(path) === pathname))?.id;
}
