import type { HomePlace, HomeSubject, HomeTreePage } from "./docs-home-page-data";

/** The most pages that a subject shows at once. One more is shown too, since a fold takes as much room. */
const MOST = 4;

const plain = (href: string) => href.replace(/[?#].*$/, "").replace(/\/+$/, "");

export const allPages = (pages: readonly HomeTreePage[]): HomeTreePage[] =>
  pages.flatMap((page) => [page, ...allPages(page.pages ?? [])]);

/**
 * Finds places in the list of pages, and gives each its title and address. One that the list lacks, as in
 * an older version, is left out, so no link leads nowhere.
 */
export function placesIn<Place extends HomePlace>(
  tree: readonly HomeSubject[],
  places: readonly Place[],
): (Place & { title: string; href: string })[] {
  const all = tree.flatMap(({ pages }) => allPages(pages));
  return places.flatMap((place) => {
    const name = place.page.replace(/^\/|\/$/g, "");
    const found = all.find(({ href }) => `/${plain(href)}`.endsWith(`/${name}`));
    if (!found) return [];
    const href = place.at ? `${plain(found.href)}#${place.at}` : found.href;
    return [{ ...place, title: found.title, href }];
  });
}

/** The pages of a subject that are in sight, and those behind a fold. */
export function foldPages(pages: readonly HomeTreePage[]) {
  const all = allPages(pages);
  const most = all.length <= MOST + 1 ? all.length : MOST;
  return { shown: all.slice(0, most), more: all.slice(most) };
}
