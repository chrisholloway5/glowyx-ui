// What scripts/docs/write-pages.ts writes into words.ts, for a checkout that hasn't run it yet.
import type { PieceWords } from "../content/words.ts";

/** Every piece that writes words of its own, in the order of the library, with their English. */
export declare const pieces: readonly PieceWords[];
