import type { WaterfallChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  chartAccessibility,
  chartBaseRows,
  chartDataRows,
  chartFrameMotion,
  chartKeyboard,
} from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const {
  hiddenSeries: _hidden,
  defaultHiddenSeries: _defaultHidden,
  onHiddenSeriesChange: _onHidden,
  timeZone: _timeZone,
  legend: _legend,
  text: _text,
  ...baseRows
} = chartBaseRows;

const waterfallChartProps = {
  data: { ...chartDataRows.data, description: "One row for each step, in their order." },
  index: { type: "LabelKey<T>", description: "The field that names the rows." },
  valueKey: {
    type: "NumericKey<T>",
    description: "The field with the change of each row: above zero is up, below zero is down.",
  },
  kindKey: {
    type: "LabelKey<T>",
    description:
      'The field that says what a row is: "change", "total" or "subtotal". Rows without it are changes. A total with a value sets the level, as a start does; one without shows the sum so far. A subtotal is the same by another name.',
  },
  total: {
    type: "string | false",
    default: '"Total"',
    description:
      "The name of a last bar with the sum, or false for none. When the last row is a total itself, none is added.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description: "Columns from left to right, or rows from top to bottom, for long names.",
  },
  connectors: {
    type: "boolean",
    default: "true",
    description: "Thin lines from the end of each bar to the next one.",
  },
  labels: {
    type: '"none" | "change" | "running"',
    default: '"change"',
    description:
      "What stands at the bars: the change with its sign, or the sum after it. Totals have their value with both. A label that its bar has no room for is left out.",
  },
  goodWhen: {
    type: '"up" | "down"',
    default: '"up"',
    description: "Which steps are the good ones. For costs that is down. It swaps the two colours.",
  },
  min: {
    type: "number",
    description:
      "The lower end of the axis. Above zero it makes small steps after a large start visible, and the totals get a break at their foot. A step that goes lower moves the end down, so none is cut.",
  },
  max: { type: "number", description: "The upper end of the axis, or that of the highest bar." },
  legend: {
    type: "boolean",
    default: "true",
    description: "Names the three kinds of bars above the plot.",
  },
  upLabel: { type: "string", default: '"Increase"', description: "Names a step up." },
  downLabel: { type: "string", default: '"Decrease"', description: "Names a step down." },
  totalSeriesLabel: {
    type: "string",
    default: '"Total"',
    description: "What the totals are called in the legend and the tooltip.",
  },
  text: {
    type: "Partial<WaterfallChartText>",
    description:
      "The words the chart writes itself, for another language: Change, Running total, the summary's sentences, the one about a total that doesn't add up, the buttons and the hidden table.",
  },
  ...baseRows,
} satisfies PropDocs<WaterfallChartOwnProps>;

export default {
  kind: "chart",
  id: "waterfall-chart",
  title: "Waterfall Chart",
  description: "Explains how a starting value becomes an end value, step by step.",
  category: "charts",
  keywords: ["bridge chart", "profit bridge", "income statement", "running total", "variance"],
  imports: ["WaterfallChart"],
  usage:
    'export function Profit() {\n  const year = [\n    { item: "Sales", amount: 9600 },\n    { item: "Refunds", amount: -1200 },\n    { item: "Wages", amount: -5300 },\n  ];\n\n  return (\n    <WaterfallChart\n      data={year}\n      index="item"\n      valueKey="amount"\n      total="Profit"\n      label="From sales to profit"\n    />\n  );\n}',
  examples: [
    "waterfall-chart-basic",
    "waterfall-chart-subtotals",
    "waterfall-chart-horizontal",
    "waterfall-chart-goodwhen-down",
    "waterfall-chart-below-zero",
  ],
  props: [
    { component: "WaterfallChart", rows: waterfallChartProps, inherits: renderNote("figure") },
  ],
  variants: {
    axes: {
      orientation: ["vertical", "horizontal"],
      labels: ["none", "change", "running"],
      connectors: ["with", "without"],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "totals",
      title: "Totals of your own",
      text: 'Give a total no value and it shows what the rows before it come to. Give it one, and it is drawn as given: if the rows come to something else, a line below the chart says so with both sums, because a chart that quietly mended it would hide a mistake in the books. The rows after it go on from the given value. `text={{ mismatch: "" }}` leaves the line out.',
    },
    {
      id: "small-steps",
      title: "Small steps after a large start",
      text: "Bars that stand on zero have to begin at zero, or their lengths say something wrong. In a waterfall the steps are what one compares, so here `min` may be above zero. The totals then have a break at their foot, and should be compared by their labels.",
    },
    {
      id: "missing-values",
      title: "Missing and zero",
      text: "A change of 0 is a short line with its label. A change of `null` counts as nothing: it has no bar, the connector runs past it, and the tooltip says No data.",
    },
    layoutNote(
      "A Waterfall Chart is 16rem tall, or 10 and 24rem with `size`. Pass `className` to change that, such as `h-80`. A horizontal one is as high as its rows need.",
      "The plot doesn't mirror in a right-to-left page, so the bars, axes and arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} The slider says each step with its sign and the sum after it: Refunds: Decrease −1,200, Running total 8,400. Steps up are tinted, steps down striped and totals solid, so they differ without colour.`,
  motion: chartFrameMotion,
} as const satisfies Item;
