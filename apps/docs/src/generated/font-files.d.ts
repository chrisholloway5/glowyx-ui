// What scripts/docs/write-pages.ts writes into font-files.ts, for a checkout that hasn't run it yet.
import type { FontFileFacts } from "../site/fonts/facts";

/** By the id of the font's entry. A font that isn't in scripts/docs/font-files.json yet isn't here. */
export declare const fontFiles: Readonly<Record<string, FontFileFacts>>;
