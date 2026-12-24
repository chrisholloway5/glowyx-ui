// What scripts/docs/write-pages.ts writes into theme-starts.ts, for a checkout that hasn't run it yet.
import type { ThemeValues } from "../content/theme-css.ts";
import type { ThemeStart } from "../theme/starts.ts";

/** Our own theme, by the names of its variables without their dashes. */
export declare const ownTheme: ThemeValues;
/** The colour themes, our own among them. */
export declare const themeStarts: readonly ThemeStart[];
