import {
  addressOf,
  colour,
  email,
  folderOf,
  isSample,
  name,
  newest,
  url,
  type VersionId,
  versions,
} from "@/content/product";
import { allSheets, fullTitle, sheetsOf } from "@/lib/handbook";

export { isSample };

export const site = {
  name,
  url,
  colour,
  email,
  description: `How to send drawings to a pen plotter with ${name}: the first plot, guides for paper, pens and ink, and every call.`,
};

export interface Page {
  title: string;
  /** One sentence for a search engine, and for whoever is sent the link. */
  description: string;
  href: string;
}

const page = (path: `/${string}`, title: string, description: string): Page => ({
  title,
  description,
  href: addressOf(path),
});

/** The pages beside the handbook. Those of the handbook are the files in content/handbook/. */
export const pages = {
  home: page("/", "From a few lines of code to ink on paper", site.description),
  news: page(
    "/changelog",
    "What's new",
    `Every version of ${name}, the newest first, with what you have to change on top.`,
  ),
};

/** Where a version begins: its first sheet. */
export function startOf(version: VersionId = newest.id): Page {
  const [first] = sheetsOf(version);
  if (!first) throw new Error(`content/handbook/${version} has no sheet`);
  return first;
}

/** For the sitemap and the pictures of shared links. */
export const allPages = (): Page[] => [
  ...Object.values(pages),
  ...allSheets().map((sheet) => ({ ...sheet, title: fullTitle(sheet) })),
];

/** What the menus need to know of the handbook, without its texts: they run in the browser. */
export const outlineOf = () =>
  versions.map(({ id }) => ({
    id,
    folder: addressOf(folderOf(id)),
    sheets: sheetsOf(id).map(({ path, number, title, chapter }) => ({
      path,
      number,
      title,
      chapter,
    })),
  }));
export type Outline = ReturnType<typeof outlineOf>;
