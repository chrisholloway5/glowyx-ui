import type { ShareBarOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const shareBarProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each part, drawn along the line in this order. Zero, negative and missing values are listed, and not drawn.",
  },
  index: { type: "LabelKey<T>", description: "The text or number field that names the parts." },
  series: {
    type: "{ key, label }",
    description:
      "The number field, and its header in a table. In TypeScript, write as const after an object you keep in a constant.",
  },
  total: {
    type: "number",
    default: "the sum of the parts",
    description:
      "The whole, where the parts don't fill it. What is left is drawn as empty track and listed. Parts that are more than the total fill the bar, and the difference stands below in words.",
  },
  restLabel: { type: "string", default: '"Free"', description: "Names what is left of total." },
  overLabel: {
    type: "string",
    default: '"{value} over"',
    description: "What stands below when the parts are more than total, with a place for {value}.",
  },
  colors: {
    type: "readonly string[]",
    default: "eight chart colours",
    description:
      "A colour for each row of data, in order: a row keeps its own when another isn't drawn. A shorter list goes to the parts as drawn, and starts again past its end.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "A bar of 6, 12 or 32 pixels.",
  },
  legend: {
    type: '"inline" | "table" | "none"',
    default: '"inline"',
    description:
      "The names with their numbers in a row that wraps, or below each other in columns. With none a table for screen readers has them, and parts can't be picked.",
  },
  labels: {
    type: "boolean",
    default: "false",
    description: "Writes the shares on the parts that are wide enough, in a bar of size lg.",
  },
  patterns: {
    type: "boolean",
    default: "false",
    description:
      "Whether parts differ by pattern as well as by colour. In forced colours they always do.",
  },
  maxSegments: {
    type: "number",
    default: "5",
    description:
      "How many parts to draw before the rest, the smallest, merge into Other, as in Donut Chart. A single one left over keeps its name and comes last.",
  },
  otherLabel: {
    type: "string",
    default: '"Other"',
    description: "The name of the merged part, and what onValueChange gets for it.",
  },
  value: {
    type: "string | null",
    description:
      "The picked part, by its text in the index field or by idKey, when you hold it. With it, with defaultValue or with onValueChange, the names are buttons.",
  },
  defaultValue: { type: "string | null", description: "The part that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the part that was picked, and with null when it is pressed again.",
  },
  idKey: {
    type: "LabelKey<T>",
    default: "the index field",
    description: "The field that tells parts apart, where two of them have the same name.",
  },
  shareLabel: {
    type: "string",
    default: '"Share"',
    description: "Text read as the share column's header.",
  },
  largestLabel: {
    type: "string",
    default: '"{name} is the largest with {share}."',
    description: "The summary for screen readers, with places for {name} and {share}.",
  },
  label: { type: "string", description: "Accessible name of the chart." },
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description: "Without a description, tells screen readers which part is the largest.",
  },
  format: chartBaseRows.format,
  locale: chartBaseRows.locale,
  indexLabel: chartBaseRows.indexLabel,
  noValueLabel: chartBaseRows.noValueLabel,
  emptyLabel: {
    type: "string",
    default: '"No data"',
    description: "Text shown below the empty track when there are no rows.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Whether the data is on its way. Without any yet, the track pulses.",
  },
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader says for the placeholder.",
  },
  animate: chartBaseRows.animate,
} satisfies PropDocs<ShareBarOwnProps>;

const shareBarSeriesProps = {
  key: { type: "string", description: "The number field this chart draws." },
  label: { type: "string", description: "Its name, read as the header of the value column." },
} satisfies PropDocs<ShareBarOwnProps["series"]>;

export default {
  kind: "chart",
  id: "share-bar",
  title: "Share Bar",
  description: "Parts of a whole on one line: storage used, a budget, a vote.",
  category: "charts",
  keywords: [
    "stacked bar",
    "single bar",
    "storage",
    "quota",
    "usage",
    "budget",
    "poll",
    "part of a whole",
  ],
  imports: ["ShareBar"],
  usage:
    'export function Storage() {\n  const files = [\n    { kind: "Photos", size: 96 },\n    { kind: "Films", size: 58 },\n    { kind: "Mail", size: 21 },\n  ];\n\n  return (\n    <ShareBar\n      data={files}\n      index="kind"\n      series={{ key: "size", label: "Size" }}\n      total={256}\n      format={{ style: "unit", unit: "gigabyte" }}\n      label="Storage"\n    />\n  );\n}',
  examples: [
    "share-bar-storage",
    "share-bar-versus",
    "share-bar-in-a-table",
    "share-bar-poll",
    "share-bar-budget",
  ],
  props: [
    { component: "ShareBar", rows: shareBarProps, inherits: renderNote("figure") },
    { component: "ShareBar series", rows: shareBarSeriesProps },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      legend: ["inline", "table", "none"],
      patterns: [false, true],
      state: ["default", "selected", "over", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], legend: ["table", "none"] },
        why: "Without rows there is no legend to place.",
      },
      { when: { state: ["empty"], patterns: [true] }, why: "Without rows there is no pattern." },
      {
        when: { state: ["selected"], legend: ["none"] },
        why: "Parts are picked by their names in the legend.",
      },
      {
        when: { size: ["sm"], patterns: [true] },
        why: "A pattern can't be seen in a bar of 6 pixels.",
      },
    ],
  },
  notes: [
    {
      id: "share-bar-or-progress",
      title: "A share bar, a pie or a progress bar",
      text: "A share bar shows how a whole is made up, in the height of a line of text: in a settings page, a card or a row of a table. A Pie Chart says the same with more room for names. For one task that runs from start to end use Progress, which tells screen readers how far it is.",
    },
    {
      id: "small-parts",
      title: "Small parts",
      text: "A part keeps 4 pixels however small it is, and the others give the room. So nothing vanishes, and the numbers beside the names have the true shares: whole percentages that add up to 100, with <1% for a part that would read 0%.",
    },
    {
      id: "more-than-the-total",
      title: "More than the total",
      text: "When the parts are more than total, the bar is full, each part has its share of the sum, and a red end and a line below say by how much. The line is for screen readers alone with legend set to none: write it beside the bar yourself there.",
    },
    layoutNote(
      "The bar is as wide as its place, and its legend wraps below it.",
      "In a right-to-left page the bar runs from the right.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the next name, in a chart whose parts can be picked." },
    { keys: "Enter or Space", action: "Picks the part, or lets go of it." },
  ],
  accessibility:
    "The chart is a figure named by label, and described by description or by a sentence on the largest part. The legend is a list or a table with every name, value and share, also of what is left; without a legend a table for screen readers has them. It is neither a progress bar nor a meter, which hold one value each. Parts are apart by gaps and stand in the order of the list, and in forced colours they differ by pattern. Parts that can be picked have a toggle button each in the legend, at least 24 pixels high; a click on the part does the same.",
  motion:
    "Parts glide to their new widths in 200 ms, and with animate set to enter the bar grows once when it is first seen. With reduced motion both happen at once.",
  variables: [
    {
      name: "--glowyx-share-bar-height",
      default: "0.75rem",
      description: "How high the bar is.",
      part: "share-bar-track",
    },
    {
      name: "--glowyx-share-bar-radius",
      type: "radius",
      default: "calc(infinity * 1px)",
      description: "The corner of the bar.",
      part: "share-bar-track",
    },
    {
      name: "--glowyx-share-bar-gap",
      default: "0.125rem",
      description: "The space between two parts.",
      part: "share-bar-track",
    },
  ],
} as const satisfies Item;
