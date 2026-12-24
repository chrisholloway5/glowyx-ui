// What scripts/docs/write-pages.ts writes into pictures.ts, for a checkout that hasn't run it yet.
import type { Width } from "../site/picture-src";

/** The pictures that lie in public/pictures, by piece: the widths of a template, or `null` for the one picture of another. */
export declare const pictures: Readonly<Record<string, readonly (Width | null)[]>>;
