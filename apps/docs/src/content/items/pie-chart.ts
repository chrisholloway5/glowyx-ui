import type { PieChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pieChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each slice. Zero, negative and missing values are in the table for screen readers, and not drawn.",
  },
  index: { type: "LabelKey<T>", description: "The text or number field that names the slices." },
  series: {
    type: "{ key, label }",
    description:
      "The number field, and its header in the table. In TypeScript, write as const after an object you keep in a constant.",
  },
  colors: {
    type: "readonly string[]",
    default: "eight chart colours",
    description:
      "A colour for each row of data, in order: a row keeps its own when another isn't drawn. A shorter list goes to the slices as drawn, and starts again past its end.",
  },
  shape: {
    type: '"full" | "half"',
    default: '"full"',
    description:
      "A disc whose slices run clockwise from the top, or its upper half, from left to right.",
  },
  labels: {
    type: '"outside" | "inside" | "legend"',
    default: '"outside"',
    description:
      "Where the names stand: beside the slices with a line to each, on the slices that are wide enough and beside the others, or in a legend.",
  },
  labelText: {
    type: '"name" | "value" | "share" | "name-share"',
    default: '"name-share"',
    description: "What stands at a slice. Without the name there, a legend has it.",
  },
  maxSegments: {
    type: "number",
    default: "5",
    description:
      "How many slices to draw before the rest, the smallest, merge into Other, as in Donut Chart. A single one left over keeps its name and comes last.",
  },
  otherLabel: {
    type: "string",
    default: '"Other"',
    description:
      "The name of the merged slice, and what onValueChange gets for it. Give it another one when your data has an Other of its own.",
  },
  sort: {
    type: '"data" | "value"',
    default: '"data"',
    description: "The slices in the order of the data, or the largest first.",
  },
  explode: {
    type: "string[]",
    default: "[]",
    description: "The slices to pull out, by their text in the index field or by idKey.",
  },
  patterns: {
    type: "boolean",
    default: "false",
    description:
      "Whether slices differ by pattern as well as by colour. In forced colours they always do.",
  },
  value: {
    type: "string | null",
    description:
      "The picked slice, by its text in the index field or by idKey, when you hold it. With it, with defaultValue or with onValueChange, the names are buttons.",
  },
  defaultValue: { type: "string | null", description: "The slice that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the slice that was picked, and with null when it is pressed again.",
  },
  idKey: {
    type: "LabelKey<T>",
    default: "the index field",
    description: "The field that tells slices apart, where two of them have the same name.",
  },
  shareLabel: {
    type: "string",
    default: '"Share"',
    description: "Text read as the share column's header.",
  },
  totalLabel: {
    type: "string",
    default: '"Total"',
    description: "Text read as the name of the table's last row.",
  },
  largestLabel: {
    type: "string",
    default: '"{name} is the largest with {share}."',
    description: "The summary for screen readers, with places for {name} and {share}.",
  },
  label: { type: "string", description: "Accessible name of the chart, and of its table." },
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description: "Without a description, tells screen readers which slice is the largest.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "A disc of 7.5, 11 or 16rem, or a half one of 9, 13 or 18rem.",
  },
  format: chartBaseRows.format,
  locale: chartBaseRows.locale,
  indexLabel: {
    type: "string",
    default: "the index field's name",
    description: "Header of the table's first column, and the name of the legend's.",
  },
  noValueLabel: chartBaseRows.noValueLabel,
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader says for the placeholder.",
  },
  animate: chartBaseRows.animate,
} satisfies PropDocs<PieChartOwnProps>;

const pieChartSeriesProps = {
  key: { type: "string", description: "The number field this chart draws." },
  label: { type: "string", description: "Its name, read as the header of the value column." },
} satisfies PropDocs<PieChartOwnProps["series"]>;

export default {
  kind: "chart",
  id: "pie-chart",
  title: "Pie Chart",
  description: "Two to six parts of a whole as slices, each with its name beside it.",
  category: "charts",
  keywords: ["pie", "half pie", "semicircle chart", "share", "part of a whole", "percentages"],
  imports: ["PieChart"],
  usage:
    'export function OrderSources() {\n  const sources = [\n    { source: "Search", orders: 420 },\n    { source: "Newsletter", orders: 260 },\n    { source: "Direct", orders: 190 },\n  ];\n\n  return (\n    <PieChart\n      data={sources}\n      index="source"\n      series={{ key: "orders", label: "Orders" }}\n      label="Where orders come from"\n    />\n  );\n}',
  examples: [
    "pie-chart-basic",
    "pie-chart-half",
    "pie-chart-many",
    "pie-chart-selectable",
    "pie-chart-patterns",
  ],
  props: [
    { component: "PieChart", rows: pieChartProps, inherits: renderNote("figure") },
    { component: "PieChart series", rows: pieChartSeriesProps },
  ],
  variants: {
    axes: {
      shape: ["full", "half"],
      labels: ["outside", "inside", "legend"],
      patterns: [false, true],
      size: ["sm", "md", "lg"],
      state: ["default", "selected"],
    },
    except: [
      {
        when: { labels: ["inside"], size: ["sm"] },
        why: "These names don't fit on slices so small, and stand beside them.",
      },
    ],
  },
  notes: [
    {
      id: "pie-donut-or-bars",
      title: "A pie, a donut or bars",
      text: "A pie answers one question: how large is this part of the whole? It does so for two to six parts. To compare the parts with each other, or to show many of them, use a Bar Chart, whose lengths are easier to judge than angles. A Donut Chart has the total in its middle and always a legend.",
    },
    {
      id: "names",
      title: "Where the names go",
      text: "Names beside the pie never overlap: they move apart, and a line leads each to its slice. They take up to three lines, and a longer one is cut there. When the chart is too narrow for them, or there are too many, a legend with every name, value and share takes their place.",
    },
    {
      id: "shares",
      title: "Shares",
      text: "Shares are whole percentages that add up to 100, so one of them may be rounded the other way. A part below half a percent that would read 0% reads <1%. Every slice is drawn at least two degrees wide, so that it can be seen.",
    },
    layoutNote(
      'The disc keeps its size, and stands in the middle of the chart. Names stand beside it from 20rem of the chart\'s own width with `size="sm"`, from 28rem by default and from 36rem with `size="lg"`. In a narrower chart the legend stands below.',
      "In a right-to-left page the legend follows the page, and the slices still run clockwise.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the next name, in a chart whose slices can be picked." },
    { keys: "Enter or Space", action: "Picks the slice, or lets go of it." },
  ],
  accessibility:
    "The chart is a figure named by label, and described by description or by a sentence on the largest slice. A table for screen readers has every name, value and share, with the rows that aren't drawn too. Every value can be seen or read without a pointer, so there is no tooltip. Slices that can be picked have a toggle button each, beside the slice or in the legend, at least 24 pixels high; a click on the slice does the same. In forced colours slices differ by pattern.",
  motion:
    "Slices glide to their new sizes in 200 ms, and with animate set to enter the pie opens once when it is first seen. A picked slice moves out in 150 ms. With reduced motion all of it happens at once.",
  size: {
    limit: 3_100,
    why: "Names that stand beside their slices, on them or in a legend, by the room there is, for a whole pie and half a one.",
  },
  variables: [
    {
      name: "--glowyx-pie-chart-gap",
      default: "1.5rem",
      description: "The space between the pie and the names beside it.",
      part: "pie-chart-body",
    },
  ],
} as const satisfies Item;
