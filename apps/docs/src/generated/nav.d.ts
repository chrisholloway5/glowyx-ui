// What scripts/docs/write-pages.ts writes into nav.ts, for a checkout that hasn't run it yet.
import type { NavCategory, NavPage } from "../site/nav";

/** Every category that has pages, in order, with its pages. */
export declare const nav: readonly NavCategory[];
/** The pages that list all pieces of a kind, such as Components. */
export declare const overviews: readonly NavPage[];
