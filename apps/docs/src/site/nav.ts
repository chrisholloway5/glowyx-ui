/** A page of the docs: its address after /docs/, and its title. */
export type NavPage = readonly [path: string, title: string];

export interface NavCategory {
  id: string;
  title: string;
  pages: readonly NavPage[];
}

/** The address of a page of the docs. */
export const docsHref = (path: string) => `/docs/${path}`;

/**
 * Where the lists of all pieces have a category: "components/#charts". One with pieces of several
 * kinds, such as typography, stands on several of those pages.
 */
export function placesOf({ id, pages }: NavCategory): string[] {
  const folders = new Set(pages.map(([path]) => path.slice(0, path.indexOf("/") + 1)));
  return [...folders].map((folder) => `${folder}#${id}`);
}

/** The category with the page at `pathname`, if it is a piece's page. */
export function categoryAt(nav: readonly NavCategory[], pathname: string): string | undefined {
  return nav.find(({ pages }) => pages.some(([path]) => docsHref(path) === pathname))?.id;
}
