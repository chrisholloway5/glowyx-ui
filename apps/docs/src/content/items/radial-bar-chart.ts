import type { RadialBarChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const radialBarChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each ring, the first outside. Of more than eight rows, all but the seven largest merge into one ring.",
  },
  index: { type: "LabelKey<T>", description: "The text or number field that names the rings." },
  series: {
    type: "{ key, label, color? } | readonly { key, label, color? }[]",
    description:
      "The number field and its header in the table, or up to three that stand behind each other on one ring. In TypeScript, write as const after an object you keep in a constant.",
  },
  max: {
    type: "number",
    default: "the end of an axis over the values",
    description:
      "What a full ring stands for, such as 1 for percentages or a goal. A larger value fills its ring and ends in an arrowhead.",
  },
  sweep: {
    type: "180 | 270 | 360",
    default: "270",
    description:
      "How far round the rings go, in degrees from the top. With 360 they stop 4 degrees short, so that a full ring isn't an empty one.",
  },
  labels: {
    type: '"start" | "legend"',
    default: '"start"',
    description:
      "Names with their values where the rings begin, or in a legend. Names without room for one line each go to the legend, and so do all with a sweep of 360.",
  },
  thickness: {
    type: '"thin" | "md" | "thick"',
    default: '"md"',
    description: "How much of its room a ring fills.",
  },
  corner: {
    type: '"square" | "round"',
    default: '"round"',
    description: "The ends of the rings.",
  },
  colorBy: {
    type: '"row" | "series"',
    default: '"row"',
    description:
      "A colour for each ring, or the series' colour for all of them. With several series each has its own.",
  },
  colors: {
    type: "readonly string[]",
    default: "eight chart colours",
    description: "A colour for each row of data, in order, with colorBy set to row.",
  },
  center: {
    type: "{ value, label? }",
    description: "What stands in the middle, such as a total, as text. The hole grows for it.",
  },
  otherLabel: {
    type: "string",
    default: '"Other"',
    description: "The name of the merged ring, and what onValueChange gets for it.",
  },
  value: {
    type: "string | null",
    description:
      "The picked ring, by its text in the index field or by idKey, when you hold it. With it, with defaultValue or with onValueChange, the names are buttons.",
  },
  defaultValue: { type: "string | null", description: "The ring that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the ring that was picked, and with null when it is pressed again.",
  },
  idKey: {
    type: "LabelKey<T>",
    default: "the index field",
    description: "The field that tells rings apart, where two of them have the same name.",
  },
  largestLabel: {
    type: "string",
    default: '"{name} is the largest with {value}."',
    description: "The summary for screen readers, with places for {name} and {value}.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description: "Without a description, tells screen readers which ring is the longest.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Rings of 12, 16 or 22rem across, and smaller in a narrower place.",
  },
  format: chartBaseRows.format,
  locale: chartBaseRows.locale,
  indexLabel: chartBaseRows.indexLabel,
  noValueLabel: chartBaseRows.noValueLabel,
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader says for the placeholder.",
  },
  animate: chartBaseRows.animate,
} satisfies PropDocs<RadialBarChartOwnProps>;

export default {
  kind: "chart",
  id: "radial-bar-chart",
  title: "Radial Bar Chart",
  description: "A few values as concentric arcs, each on its own track.",
  category: "charts",
  size: {
    limit: 3_500,
    why: "Names where the rings begin or in a legend, parts that stand behind each other on a ring, and a text in the middle are all its own.",
  },
  keywords: [
    "radial bar",
    "activity rings",
    "circular bar",
    "concentric arcs",
    "goals",
    "progress",
  ],
  imports: ["RadialBarChart"],
  usage:
    'export function Goals() {\n  const goals = [\n    { goal: "Move", reached: 0.86 },\n    { goal: "Stand", reached: 0.75 },\n    { goal: "Sleep", reached: 0.94 },\n  ];\n\n  return (\n    <RadialBarChart\n      data={goals}\n      index="goal"\n      series={{ key: "reached", label: "Reached" }}\n      max={1}\n      format={{ style: "percent" }}\n      label="Goals of today"\n    />\n  );\n}',
  examples: [
    "radial-bar-chart-basic",
    "radial-bar-chart-center",
    "radial-bar-chart-stacked",
    "radial-bar-chart-selectable",
  ],
  props: [
    { component: "RadialBarChart", rows: radialBarChartProps, inherits: renderNote("figure") },
  ],
  variants: {
    axes: {
      sweep: ["180", "270", "360"],
      thickness: ["thin", "md", "thick"],
      labels: ["start", "legend"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], sweep: ["180", "360"] },
        why: "Without rows there are no rings to turn.",
      },
      {
        when: { state: ["empty"], thickness: ["thin", "thick"] },
        why: "Without rows no ring has a thickness.",
      },
      {
        when: { state: ["empty"], labels: ["legend"] },
        why: "Without rows there are no names to place.",
      },
      {
        when: { state: ["empty"], size: ["sm", "lg"] },
        why: "The words for no data have one size.",
      },
      {
        when: { sweep: ["360"], labels: ["start"] },
        why: "Rings that go all the way round leave no room for names where they begin.",
      },
    ],
  },
  notes: [
    {
      id: "radial-bar-or-bar",
      title: "When bars are better",
      text: "For the same value, an outer ring is longer than an inner one. So every ring has a full track to read its length against, and its number is written beside it. The chart suits a few values that each have a goal. Where people compare the values with each other, or there are more than six, use Bar Chart or Bar List.",
    },
    {
      id: "zero-and-missing",
      title: "Zero, missing and negative values",
      text: "Zero leaves its track empty, and a missing value has a dashed one. A ring can't begin before its start, so a negative value has a dashed track too, with its number beside it.",
    },
    layoutNote(
      "The rings never get larger than their size, and shrink with a narrow place. As soon as the names have no room beside them, a legend below has the names and values.",
      "The rings run clockwise from the top in a right-to-left page too, as in Pie Chart.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the next name, in a chart whose rings can be picked." },
    { keys: "Enter or Space", action: "Picks the ring, or lets go of it." },
  ],
  accessibility:
    "The chart is a figure named by label, and described by description or by a sentence on the longest ring. Every value is on show beside the rings or in the legend, and a table for screen readers has them all, also those of merged rows. Rings are apart by place and name, and in forced colours by pattern. Rings that can be picked have a toggle button each, at least 24 pixels high, where they begin or in the legend; a click on the ring does the same.",
  motion:
    "Rings change their length in 150 ms, and with animate set to enter they grow once when the chart is first seen. With reduced motion both happen at once.",
  variables: [
    {
      name: "--glowyx-radial-bar-chart-gap",
      default: "1.5rem",
      description: "The space between the rings and the names beside them.",
      part: "radial-bar-chart-body",
    },
  ],
} as const satisfies Item;
