// What scripts/docs/write-pages.ts writes into nav.ts, for a checkout that hasn't run it yet.
import type { NavCategory, NavDoor, NavPage } from "../site/nav";

/** The guides that have their words. */
export declare const guides: readonly NavPage[];
/** The pages that hold all pieces of a kind, such as All components. */
export declare const doors: readonly NavDoor[];
/** Every category of drawn pieces, and the hooks, in order, with their pages. */
export declare const nav: readonly NavCategory[];
