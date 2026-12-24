// What scripts/docs/write-pages.ts writes into search.ts, for a checkout that hasn't run it yet.
import type { Door } from "../site/search/search-dialog";

/** The ways into the site that search offers before anything is typed. */
export declare const doors: readonly Door[];
/** Words to try, each of which finds something. */
export declare const examples: readonly string[];
