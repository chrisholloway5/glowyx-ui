import type { SitePage } from "./pages.ts";
import { SITE_URL } from "./site.ts";

/**
 * Whether a page also exists as Markdown, at index.md beside it: every page of the docs and the changelog but those that
 * only show a part of another, such as one group of variables.
 */
export const hasTwin = ({ path, soon }: Pick<SitePage, "path" | "soon">): boolean =>
  !soon && /^\/(?:docs|changelog)\//.test(path) && !/^\/docs\/variables\/./.test(path);

/** The whole address of a page's Markdown. */
export const twinUrl = (path: string) => `${SITE_URL}${path}index.md`;
