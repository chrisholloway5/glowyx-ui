/** Coloured code as data: what the panel prints, what a late file holds, and a command. */

/**
 * What a piece of code is. `f` plain text and names, `k` a keyword, `s` a string, `c` a number or
 * another constant, `p` punctuation, `m` a comment. app/styles/page.css has the colour of each.
 */
export type Ink = "f" | "k" | "s" | "c" | "p" | "m";

export type Runs = readonly (readonly [ink: Ink, text: string])[];

/** The code without its colours: what Copy takes. */
export const textOf = (runs: Runs): string => runs.map(([, text]) => text).join("");

const entities: Readonly<Record<string, string>> = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };

/** The code as HTML, for an element inside one with the class `code`. Plain text has no tag of its own. */
export const htmlOf = (runs: Runs): string =>
  runs
    .map(([ink, text]) => {
      const safe = text.replace(/[&<>]/g, (sign) => entities[sign] ?? sign);
      return ink === "f" ? safe : `<span class="${ink}">${safe}</span>`;
    })
    .join("");

/**
 * Runs as a file holds them: the ink and the length of each ("k6f1s12"), then the whole text. Written
 * out in pairs, the ten thousand files of the site would weigh twice as much.
 */
export type PackedRuns = readonly [inks: string, text: string];

export const pack = (runs: Runs): PackedRuns => [
  runs.map(([ink, text]) => `${ink}${text.length}`).join(""),
  textOf(runs),
];

/** Whether the inks are those of this text: together they are as long. */
export const isWhole = ([inks, text]: PackedRuns): boolean =>
  (inks.match(/\d+/g) ?? []).reduce((sum, length) => sum + Number(length), 0) === text.length;

export function unpack([inks, text]: PackedRuns): Runs {
  let at = 0;
  return [...inks.matchAll(/([fkscpm])(\d+)/g)].map(([, ink, length]) => {
    const start = at;
    at += Number(length);
    return [ink as Ink, text.slice(start, at)] as const;
  });
}
