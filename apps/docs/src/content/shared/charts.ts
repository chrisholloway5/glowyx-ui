import type { PropRow } from "../types.ts";

/** What the pages of several charts say in the same words. */

/** The theme's chart colours, for an app whose own are too faint. */
export const chartColoursCode = `:root {
  --chart-1: oklch(0.5 0.22 265);
  --chart-2: oklch(0.59 0.17 38);
  --chart-3: oklch(0.65 0.13 82);
  --chart-4: oklch(0.6 0.09 195);
  --chart-5: oklch(0.42 0.14 330);
}

.dark {
  --chart-1: oklch(0.7 0.16 265);
  --chart-2: oklch(0.72 0.15 38);
  --chart-3: oklch(0.87 0.14 90);
  --chart-4: oklch(0.8 0.1 190);
  --chart-5: oklch(0.6 0.15 330);
}`;

/** The note every chart page ends its notes with. */
export const chartColoursNote = {
  id: "chart-colours",
  title: "Chart colours",
  text: "Charts draw their series in five colour tokens, `--chart-1` to `--chart-5`. The Glowyx theme sets each one in light and dark mode at a contrast of 3:1 or more against the card, background and popover colours, and adding a chart brings them. If your app already defines shadcn's chart tokens, the CLI keeps yours. shadcn/ui's default chart colours are greys, and some are too faint for charts: put the ones below in their place, or check each of yours at 3:1 against the surface your charts sit on. Charts need whole colours, such as `hsl(12 76% 61%)`, in these variables and in `--muted-foreground`. A theme that came from Tailwind CSS v3 may hold bare numbers, such as `12 76% 61%`, which leave the charts without colours: move `hsl()` from `@theme` into the variables.",
  code: chartColoursCode,
  lang: "css" as const,
};

/** The motion note Bar Chart and Donut Chart share, about the parts each draws. */
export const chartMotionNote = (parts: "Bars" | "Segments") =>
  `${parts} change over 150 ms when the data changes, and at once with reduced motion.`;

/** A chart page's "Size and layout" note: its own size, what charts share, and its own right-to-left. */
export const layoutNote = (size: string, rightToLeft: string) => ({
  id: "layout",
  title: "Size and layout",
  text: `${size} A chart lays itself out by its own width, not the screen's, so a chart in a narrow card behaves as it does on a phone. Because of that it takes no width from its content, and shrinks to nothing where only the content would give it one: in a flex row, in a flex column with \`items-center\`, and in a grid with \`place-items-center\`. There, give it \`w-full\` or a width, or \`flex-1\` in a row. ${rightToLeft}`,
});

/** The rows charts share. A table that lists its rows in its props' own order names each one, rather than spreading them. */
export const chartRows = {
  index: {
    type: "LabelKey<T>",
    description:
      "The text or number field that names each row: shown as written on the x axis, in the tooltip and in the table. Format dates yourself, because there is no time scale.",
  },
  label: {
    type: "string",
    description:
      "Accessible name of the chart, and of its keyboard slider and table where it has them.",
  },
  description: {
    type: "string",
    description: "What the chart shows, read after its name.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description:
      'How values are written as text, such as { style: "currency", currency: "USD" }. They are rounded as Intl.NumberFormat does by default, which writes 0.09% as 0%: for shares below 1%, pass { style: "percent", maximumFractionDigits: 2 }.',
  },
  legend: {
    type: "boolean",
    default: "more than one series",
    description: "Shows the series' names above the plot.",
  },
  axisFormat: {
    type: "Intl.NumberFormatOptions",
    default: "format, with the decimals the ticks need",
    description:
      "How the y axis writes its ticks. By default numbers and money are compact, such as $1.5K, and units and percentages are written out.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description:
      "The language numbers are written in. Without it they are in US English until the page hydrates, then in the visitor's language. Pass it to keep numbers in one language from the first paint.",
  },
  indexLabel: {
    type: "string",
    default: "the index field's name",
    description: "Header of the table's first column.",
  },
  emptyLabel: {
    type: "string",
    default: '"No data"',
    description: "Text shown, and read, when there is no data.",
  },
  noValueLabel: {
    type: "string",
    default: '"No data"',
    description: "Text shown, and read, for a missing value.",
  },
} satisfies Record<string, PropRow>;

/** The rows of one series, for the charts on two axes. */
export const chartSeriesRows = {
  key: { type: "string", description: "The number field this series draws." },
  label: {
    type: "string",
    description:
      "Its name in the legend, the tooltip and the table, and in what screen readers read for each value.",
  },
  color: {
    type: "string",
    default: "var(--chart-<n>)",
    description:
      "Any CSS colour. Keep it at a contrast of 3:1 against the surface the chart sits on.",
  },
} satisfies Record<string, PropRow>;
