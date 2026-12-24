// What scripts/docs/write-pages.ts writes into variables.ts, for a checkout that hasn't run it yet.
import type { VariableGroup } from "../site/variables/rows.ts";

/** Every variable that an app may set, by its group. */
export declare const variables: readonly VariableGroup[];
