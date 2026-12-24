import type { SitePage } from "./pages.ts";
import { SITE_URL } from "./site.ts";

/**
 * Whether a page also exists as Markdown, at index.md beside it: every page of the docs but those that
 * only show a part of another, such as one category of icons.
 */
export const hasTwin = ({ path, soon }: Pick<SitePage, "path" | "soon">): boolean =>
  !soon && path.startsWith("/docs/") && !/^\/docs\/(?:icons|variables)\/./.test(path);

/** The whole address of a page's Markdown. */
export const twinUrl = (path: string) => `${SITE_URL}${path}index.md`;
