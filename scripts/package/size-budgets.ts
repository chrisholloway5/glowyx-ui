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
  // 1,600 until a Pause Motion button could hold it and its words stayed on one line in Firefox, which
  // are 90 bytes together, and until it looked at the address of a link in `render`, which is 380.
  "gradient-text": 2_200,
};

/**
 * The most that pieces weigh together in an app that uses them, with every file of ours that they
 * bring. `without` names the files that an app takes only when it asks for what they do.
 */
export const together: Readonly<
  Record<string, { names: readonly string[]; budget: number; without: readonly string[] }>
> = {
  "data grid": {
    names: ["useDataTable", "DataGrid"],
    budget: 36_000,
    without: [
      "data-grid-editing",
      "data-grid-editing-fields",
      "data-grid-clipboard",
      "selection-sums",
      "use-grid-history",
      "use-grid-rows",
      "calendar",
      "dialog",
      "menu",
      "select",
    ],
  },
};

/**
 * What the drawn icons may cost whoever installs the package. There are thousands of them, and there
 * will be more, but none of these may grow with a page that uses a few.
 */
export const drawnIcons = {
  /** One in one style, minified and gzipped, with the lines that all icons share. */
  alone: 800,
  /** Their files in the package. An install takes time for each, above all on Windows. */
  files: 300,
  /** All of these files together. */
  bytes: 24_000_000,
  /** What TypeScript reads more for a page that takes an icon from `glowyx-ui/icons`, in symbols. */
  symbols: 110_000,
  /** The same for one that takes it from `glowyx-ui/icons/calendar`. */
  symbolsByPath: 2_500,
} as const;
