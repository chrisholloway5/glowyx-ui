import type { PropRow } from "../types.ts";

/** What the pages of Heatmap and Calendar Heatmap say in the same words. */

export const heatmapRows = {
  scale: {
    type: "ColorScaleOptions",
    default: '{ type: "sequential", steps: 5, method: "equal" }',
    description:
      'How values turn into steps of colour, as plain data: type "sequential" or "diverging" with a midpoint; 3, 5 or 7 steps; method "equal", "quantile" or "sqrt"; or your own thresholds or domain.',
  },
  valueLabel: {
    type: "string | { one, other }",
    description:
      'What a value is, with a place for {value}: "{value} km", or a text for each plural form, such as { one: "{value} order", other: "{value} orders" }. Tooltip, slider and table say it.',
  },
  legend: {
    type: "boolean",
    default: "true",
    description: "Whether the steps, or the categories, are explained below.",
  },
  rangeLabel: {
    type: "(from, to) => string",
    default: '"0 to 40"',
    description:
      "What a screen reader says of a step in the legend. from or to is null for one without an end.",
  },
} satisfies Record<string, PropRow>;

/** The note on the colours of both, before the one on all charts. */
export const heatmapColoursNote = {
  id: "steps-of-colour",
  title: "Steps of colour",
  text: 'The steps are read from `--chart-scale-1` to `--chart-scale-7`, or from `--chart-diverging-1` to `--chart-diverging-7`, and the chart has its own blues and browns for a theme without them. The text on each step is read from the same names with `on`, such as `--chart-scale-on-1`: set both together. A few steps can be matched to the key below the chart, which a smooth ramp can\'t. One value that is far above all others leaves the rest in the palest step: `method: "quantile"` gives each step about as many cells, and `method: "sqrt"` makes the low steps narrow, which suits counts.',
};
