/**
 * A file's code is a page of its own, once for the whole site: people can open it, and the pages that
 * show it fetch it. Both ends of that are here, without anything only a server has.
 */

/** Where the code of a file is, such as "examples/button-variants.tsx". */
export const codeHref = (path: string) => `/code/${path}.html`;

/** The page: the code alone, in the browser's own colours. Search engines have the page that shows it. */
export function codePage(path: string, html: string): string {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><meta name="robots" content="noindex"><title>${path}</title>${html}`;
}

/** The highlighted code in such a page. */
export function codeIn(page: string): string {
  const start = page.indexOf("<pre");
  if (start === -1) throw new Error("There is no code in this page");
  return page.slice(start);
}
