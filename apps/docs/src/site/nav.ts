/** A page of the docs: its address after /docs/, or a whole one that begins with a slash, and its title. */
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

/** "button-group" as "Button Group": most titles are their piece's id in words. */
export const titleOfId = (id: string): string =>
  id
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

/** A category as the generated list has it: pieces of one folder, each by its id, and its title where the id doesn't say it. */
export type PackedCategory = readonly [
  id: string,
  title: string,
  all: NavPage,
  folder: string,
  pieces: readonly (string | readonly [id: string, title: string])[],
];

/** The list of all pages is in the script of every page, so it says nothing twice. */
export const unpack = (packed: readonly PackedCategory[]): readonly NavCategory[] =>
  packed.map(([id, title, all, folder, pieces]) => ({
    id,
    title,
    all,
    pages: pieces.map((piece): NavPage => {
      const [name, text] = typeof piece === "string" ? [piece, titleOfId(piece)] : piece;
      return [`${folder}/${name}/`, text];
    }),
  }));

/** Pages beside the docs that the sidebar and the menu lead to. */
export const beside: readonly NavPage[] = [["/changelog/", "Changelog"]];

/** The address of a page of the docs, or of one beside them. */
export const docsHref = (path: string) => (path.startsWith("/") ? path : `/docs/${path}`);

// The host answers without the slash too.
const ended = (pathname: string) => (pathname.endsWith("/") ? pathname : `${pathname}/`);

const isAt = (pathname: string) => {
  const at = ended(pathname);
  return ([path]: readonly [path: string, ...rest: unknown[]]) => docsHref(path) === at;
};

/** Whether a page of the docs is the one at `pathname`. */
export const isCurrent = (page: NavPage | NavDoor, pathname: string): boolean =>
  isAt(pathname)(page);

/** Whether the page at `pathname` is one of those behind this door, such as a font's behind Fonts or a version's behind Changelog. Components have links of their own. */
export const isInside = ([path, , count]: NavPage | NavDoor, pathname: string): boolean =>
  (count !== undefined || path.startsWith("/")) &&
  path !== "components/" &&
  ended(pathname).startsWith(docsHref(path));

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
