/** What our code may weigh, in gzipped bytes. */

/**
 * The most a piece's own file may weigh, minified, with all that it imports left out. A piece that
 * has to weigh more says so in its entry: `size: { limit, why }`.
 */
export const limits = {
  component: 3_000,
  chart: 3_000,
  effect: 2_500,
  icon: 1_500,
  hook: 1_500,
  lib: 2_500,
} as const;

/**
 * The most an effect may weigh in an app that uses it alone, with every file of ours that it brings,
 * by the name of its file. Only for effects whose weight with their shared code somebody has to know.
 */
export const effects: Readonly<Record<string, number>> = {
  aurora: 1_900,
  // 1,600 until its words stayed on one line in Firefox, which is 52 bytes: it had 2 to spare.
  "gradient-text": 1_700,
};
