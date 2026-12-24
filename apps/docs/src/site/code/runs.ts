/** Coloured code as data: what the panel prints, what a late file holds, and a command. */

/**
 * What a piece of code is. `f` plain text and names, `k` a keyword, `s` a string, `c` a number or
 * another constant, `p` punctuation, `m` a comment.
 */
export type Ink = "f" | "k" | "s" | "c" | "p" | "m";

export type Runs = readonly (readonly [ink: Ink, text: string])[];

/** The code without its colours: what Copy takes. */
export const textOf = (runs: Runs): string => runs.map(([, text]) => text).join("");
