import type { ChartLegendOwnProps, ChartLegendSeries, ChartSizeLegendOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const legendProps = {
  series: { type: "ChartLegendSeries[]", description: "What to name, in the chart's order." },
  swatch: {
    type: '"line" | "bar" | "area" | "point" | "dot" | "cell"',
    default: '"line"',
    description: "The sample before each name, as the chart draws it.",
  },
  mode: {
    type: '"static" | "toggle" | "select"',
    default: '"static"',
    description:
      'With "toggle" each name is a button that hides or shows its series; a double press, or Shift with a press, leaves only that one. With "select" people pick one name.',
  },
  hidden: {
    type: "string[]",
    description: 'The hidden keys in mode "toggle", when you hold them.',
  },
  defaultHidden: {
    type: "string[]",
    default: "[]",
    description: "The keys that are hidden to begin with.",
  },
  onHiddenChange: { type: "(keys) => void", description: "Called with the keys to hide." },
  value: {
    type: "string | null",
    description: 'The picked key in mode "select", when you hold it.',
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The key that is picked to begin with.",
  },
  onValueChange: {
    type: "(key) => void",
    description: "Called with the key that was picked, and with null when it is pressed again.",
  },
  onItemHover: {
    type: "(key) => void",
    description:
      "Called with the key a mouse or the focus is on, to let the others fade, and with null when it goes.",
  },
  values: {
    type: "Record<string, string>",
    description:
      "A text after each name, by its key, such as the latest value. With one the legend is a table.",
  },
  shares: {
    type: "Record<string, string>",
    description: "A second text in grey, by key, such as a share.",
  },
  placement: {
    type: '"top" | "bottom" | "end"',
    default: '"top"',
    description: "A row above or below the plot, or a column beside it.",
  },
  size: { type: '"sm" | "md"', default: '"sm"', description: "How large the text is." },
  label: { type: "string", default: '"Series"', description: "Names the group of buttons." },
  valueLabel: {
    type: "string",
    default: '"Value"',
    description: "Header of the values, for screen readers.",
  },
  shareLabel: {
    type: "string",
    default: '"Share"',
    description: "Header of the shares, for screen readers.",
  },
  showAllLabel: {
    type: "string",
    default: '"Show all {count}"',
    description: "On the button that unfolds more than eight names.",
  },
  showFewerLabel: {
    type: "string",
    default: '"Show fewer"',
    description: "On the same button when all show.",
  },
} satisfies PropDocs<ChartLegendOwnProps>;

const seriesRows = {
  key: { type: "string", description: "Tells the series apart." },
  label: { type: "string", description: "Its name." },
  color: {
    type: "string",
    default: "the chart colour of its place",
    description: "Any CSS colour.",
  },
  swatch: {
    type: "ChartSwatchKind",
    default: "the legend's",
    description: "Its own sample, in a chart that mixes bars and lines.",
  },
} satisfies PropDocs<ChartLegendSeries>;

const sizeRows = {
  sizes: {
    type: "{ size: number; label: string }[]",
    description:
      "Up to three sizes, as the chart draws them: the diameter in pixels, and what it stands for.",
  },
  label: { type: "string", description: "Says what the size means, such as Population." },
} satisfies PropDocs<ChartSizeLegendOwnProps>;

export default {
  kind: "chart",
  id: "chart-legend",
  title: "Chart Legend",
  description: "Names the series of a chart, and lets people hide them or single one out.",
  category: "charts",
  keywords: ["key", "series toggle", "chart key", "filter series", "colour key"],
  imports: ["ChartLegend"],
  usage:
    'export function Shops() {\n  return (\n    <ChartLegend\n      series={[\n        { key: "north", label: "North" },\n        { key: "south", label: "South" },\n      ]}\n    />\n  );\n}',
  picture: { example: "chart-legend-values" },
  examples: [
    "chart-legend-basic",
    "chart-legend-toggle",
    "chart-legend-values",
    "chart-legend-sizes",
  ],
  props: [
    { component: "ChartLegend", rows: legendProps, inherits: renderNote("div") },
    { component: "ChartLegend series", rows: seriesRows },
    { component: "ChartSizeLegend", rows: sizeRows, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      swatch: ["line", "bar", "area", "point", "dot", "cell"],
      mode: ["static", "toggle", "select"],
      placement: ["top", "end"],
      values: [false, true],
      size: ["sm", "md"],
    },
    except: [
      {
        when: { mode: ["toggle", "select"], values: [true] },
        why: "The look is that of the buttons, and is shown without values.",
      },
    ],
  },
  notes: [
    {
      id: "in-a-chart",
      title: "In a chart",
      text: 'Charts with more than one series draw their own legend: `legend="toggle"` makes it buttons, and `legendPlacement` moves it. Use this one for several charts at once, with `legend={false}` and the same `hiddenSeries` on each.',
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Moves from name to name, when they are buttons." },
    { keys: "Enter or Space", action: "Hides, shows or picks the series." },
    { keys: "Shift + Enter", action: "Leaves only that series, and again brings all back." },
  ],
  accessibility:
    "Buttons say by aria-pressed whether their series shows or is picked. A plain legend inside a chart is hidden from screen readers, because the chart's slider and table name every series; elsewhere it is a list, and with values it is a table with headers. Samples repeat the dash, the pattern and the shape of their series, so names and marks meet without colour. Give a series that is switched off back with the same button: the last one that shows brings all back.",
  variables: [
    {
      name: "--glowyx-chart-legend-gap",
      default: "1rem",
      description: "The space between two names in a line.",
      part: ["chart-legend", "chart-legend-list"],
    },
    {
      name: "--glowyx-chart-legend-swatch-size",
      default: "0.625rem",
      description: "How large the sample before a name is. That of an area or a line is wider.",
      part: "chart-swatch",
    },
    {
      name: "--glowyx-chart-legend-list-height",
      default: "8rem",
      description:
        "How high the names below a narrow chart get together before they scroll, where they stand in a column.",
    },
  ],
} as const satisfies Item;
