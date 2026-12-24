import type { ChartBaseProps } from "glowyx-ui";
import type { PropDocs, PropRow } from "../types.ts";
import { chartRows } from "./charts.ts";

/** What the pages of the charts on a ChartFrame say in the same words. */

/** The rows of ChartBaseProps. A chart spreads them after its own. */
export const chartBaseRows = {
  label: chartRows.label,
  description: chartRows.description,
  showLabel: {
    type: "boolean",
    default: "false",
    description: "Writes label and description above the chart, for one without a heading.",
  },
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers in a sentence where each series starts, ends, and is highest and lowest.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "10, 16 or 24rem high, with fewer or more ticks. A height in className wins. A horizontal chart is as high as its rows need.",
  },
  legend: {
    type: 'boolean | "toggle"',
    default: "more than one series",
    description:
      'Names the series. Names that need several rows on a phone make the chart higher, and the plot stays. With "toggle" each name is a button that hides or shows its series; a double press leaves only that one.',
  },
  legendPlacement: {
    type: '"top" | "bottom" | "end"',
    default: '"top"',
    description: "Where the names stand. end is beside the plot, and below it in a narrow place.",
  },
  tooltip: {
    type: "boolean | ChartTooltipOptions",
    default: "true",
    description:
      "The values of the row one is on, and how they show: placement, sort, total, compare, max, pinnable and content. They are on the Chart Tooltip page.",
  },
  indexAxis: {
    type: "ChartIndexAxisProps",
    description:
      "The names of the rows: labels, title, angle, group and icons. They are on the Chart Axis page.",
  },
  valueAxis: {
    type: "ChartValueAxisProps",
    description:
      "The numbers of the values: side, placement, title, ticks, hidden and reverse. They are on the Chart Axis page.",
  },
  grid: {
    type: "ChartGridProps",
    description:
      'Which gridlines there are: { lines: "value" | "index" | "both" | "none", dashed: true }.',
  },
  guide: {
    type: '"index" | "value" | "both" | "none"',
    default: '"index"',
    description: "The lines from the row one is on: at the row, at its value, both or none.",
  },
  rowWidth: {
    type: "string",
    description:
      'At least this wide for each row, such as "3rem". A plot that needs more room scrolls sideways, and the value axis stays.',
  },
  group: {
    type: "boolean",
    default: "true",
    description: "Whether the chart follows the others of a Chart Group around it.",
  },
  format: chartRows.format,
  axisFormat: chartRows.axisFormat,
  locale: chartRows.locale,
  timeZone: {
    type: "string",
    default: '"UTC"',
    description: 'Whose clock and calendar a time axis shows, such as "Europe/Paris".',
  },
  annotations: {
    type: "ChartAnnotation[]",
    description:
      "Targets, limits, shaded stretches, events and notes, as plain data. They are on the Chart Annotations page.",
  },
  animate: {
    type: '"change" | "enter" | "none"',
    default: '"change"',
    description:
      "Values glide to new ones; with enter the chart also draws itself in once, when it is first seen.",
  },
  range: {
    type: "[from: number, to: number] | null",
    description:
      "The part of the index axis that shows, when you hold it: row numbers from 0, milliseconds on a time axis, or numbers. null shows all.",
  },
  defaultRange: {
    type: "[from: number, to: number] | null",
    default: "null",
    description: "The part that shows to begin with.",
  },
  onRangeChange: {
    type: "(range) => void",
    description: "Called when a zoom or a brush in the chart asks for another part.",
  },
  hiddenSeries: {
    type: "string[]",
    description: "The keys of the series that are switched off, when you hold them.",
  },
  defaultHiddenSeries: {
    type: "string[]",
    default: "[]",
    description: "The keys that are switched off to begin with.",
  },
  onHiddenSeriesChange: {
    type: "(keys) => void",
    description: "Called with the keys that the legend wants switched off.",
  },
  value: {
    type: "string | null",
    description:
      "The picked row, by its text in the index field or by idKey, when you hold it. With it, with defaultValue or with onValueChange, a click, a tap or Enter picks a row, and a button below the chart does the same.",
  },
  defaultValue: { type: "string | null", description: "The row that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the row that was picked, and with null when it is pressed again.",
  },
  idKey: {
    type: "LabelKey<T>",
    default: "the index field",
    description: "The field that tells rows apart, where two of them have the same text.",
  },
  indexLabel: chartRows.indexLabel,
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
  loading: {
    type: "boolean",
    default: "false",
    description:
      "Whether the data is on its way. Without any yet, a quiet placeholder stands in the chart's place.",
  },
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description:
      "What a screen reader says for the placeholder. Whoever was on the plot is there again when the rows come back.",
  },
  text: {
    type: "Partial<ChartFrameText>",
    description:
      "The words the chart writes itself, for another language: the total, that every series is switched off, the summary's sentences, the buttons and the hidden table.",
  },
  children: {
    type: "ReactNode",
    description: "What is added to the chart, such as a brush below the plot.",
  },
} satisfies PropDocs<ChartBaseProps>;

/** The row of `data`, and of `index` for a chart that has a time axis. */
export const chartDataRows = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each point. More than 500 are thinned for drawing, with every peak kept; tooltip and table keep to your numbers.",
  },
  index: {
    type: "LabelKey<T> | TimeKey<T>",
    description:
      'The field that names each row: a text as written, or with indexScale="time" a date.',
  },
  indexScale: {
    type: '"label" | "time" | "number"',
    default: '"label"',
    description: "Rows one after the other, or at their true distance by time or by number.",
  },
} satisfies Record<string, PropRow>;

export const chartKeyboard = [
  { keys: "Tab", action: "Moves to the plot, at the latest row, or at the one you left." },
  {
    keys: "Arrow Right or Arrow Up",
    action: "Moves to the next row. Where rows run down, Arrow Down does, and Arrow Up goes back.",
  },
  { keys: "Arrow Left or Arrow Down", action: "Moves to the previous row." },
  { keys: "Page Up or Page Down", action: "Jumps a tenth of the rows." },
  { keys: "Home or End", action: "Moves to the first or the last row." },
  { keys: "Enter or Space", action: "Picks the row, in a chart whose rows can be picked." },
  { keys: "Escape", action: "Hides the tooltip." },
] as const;

/** What every chart on a ChartFrame does for people who don't see it, or don't use a mouse. */
export const chartAccessibility =
  "The chart is a figure named by label, and described by description or by a summary in words. Its plot is one stop in the Tab order, a slider that reads each row with its values. Touch users tap or slide sideways, and the page still scrolls. A table of every value follows the plot for screen readers, with the series that are switched off too; above 500 rows it has the count, the lowest, the median and the highest of each series. Forced colours and print keep the marks.";

export const chartFrameMotion =
  "Values glide to their new places in 200 ms. With reduced motion, in a hidden tab and above 1,000 marks they are there at once. The tooltip follows the pointer at once.";
