import type { ParetoChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  chartAccessibility,
  chartBaseRows,
  chartFrameMotion,
  chartKeyboard,
} from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const paretoChartProps = {
  data: {
    type: "readonly T[]",
    description: "One row for each cause, in any order: the chart sorts them and adds them up.",
  },
  index: { type: "LabelKey<T>", description: "The field that names the causes." },
  valueKey: {
    type: "NumericKey<T>",
    description:
      "The field with their numbers. A row without one, or with one below zero, is left out and counted in the summary.",
  },
  valueLabel: {
    type: "string",
    default: '"Value"',
    description: "What the numbers are, in the legend, the tooltip and the table.",
  },
  threshold: {
    type: "number | false",
    default: "0.8",
    description:
      "The share that the first causes together have to reach to stand out, from 0 to 1. The bars after them are pale. false leaves it out.",
  },
  maxBars: {
    type: "number",
    default: "12",
    description: "Of more causes, the smallest become one bar at the end.",
  },
  otherLabel: {
    type: "string",
    default: '"Other"',
    description: "The name of that bar. A row of your data that has this name goes into it.",
  },
  labels: {
    type: '"none" | "values"',
    default: '"none"',
    description: "Writes each value in its bar, or beyond the end of a short one.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description: "horizontal has the bars below each other, for long names.",
  },
  color: {
    type: "string",
    default: "var(--chart-1)",
    description: "Any CSS colour for the bars, at 3:1 against the surface the chart sits on.",
  },
  cumulativeLabel: {
    type: "string",
    default: '"Running share"',
    description: "The name of the line.",
  },
  shareLabel: {
    type: "string",
    default: '"Share"',
    description: "Header of the column of shares in the table for screen readers.",
  },
  largestText: {
    type: "string",
    default: '"{name} is the largest with {value}, {share}."',
    description: "The first sentence of the summary.",
  },
  thresholdText: {
    type: "string",
    default: '"{count} of {total} causes make up {share}."',
    description:
      "The sentence on the threshold, with the share that the causes really have together.",
  },
  leftOutText: {
    type: "string",
    default: '"Not shown, without a value or with one below zero: {count}."',
    description: "The sentence on rows that can't be shown.",
  },
  ...chartBaseRows,
} satisfies PropDocs<ParetoChartOwnProps>;

export default {
  kind: "chart",
  id: "pareto-chart",
  title: "Pareto Chart",
  description: "Sorted bars with a rising line of their share, to find the few causes that matter.",
  category: "charts",
  keywords: ["80/20", "sorted bars", "cumulative share", "root cause", "quality", "defects"],
  imports: ["ParetoChart"],
  usage:
    'export function Returns() {\n  const reasons = [\n    { reason: "Too small", parcels: 61 },\n    { reason: "Damaged", parcels: 19 },\n    { reason: "Colour", parcels: 27 },\n  ];\n\n  return (\n    <ParetoChart\n      data={reasons}\n      index="reason"\n      valueKey="parcels"\n      valueLabel="Parcels"\n      label="Reasons for returns"\n    />\n  );\n}',
  examples: [
    "pareto-chart-basic",
    "pareto-chart-other",
    "pareto-chart-no-threshold",
    "pareto-chart-horizontal",
  ],
  props: [{ component: "ParetoChart", rows: paretoChartProps, inherits: renderNote("figure") }],
  variants: {
    axes: {
      threshold: ["with", "without"],
      labels: ["none", "values"],
      orientation: ["vertical", "horizontal"],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "two-axes",
      title: "One scale on both sides",
      text: "The end axis has its 100% exactly where the start axis has the sum of all values. So the line begins at the top of the first bar, and its height over a bar can be compared with the bars. With two axes that each fit their own numbers the line would cross the bars at a place that means nothing. For the same reason the two ends can't be set.",
    },
    {
      id: "threshold",
      title: "The causes that stand out",
      text: "Bars keep their colour up to the one that takes the line to the `threshold`. When only the bar of all others gets it there, no bar is pale: there are no few causes that matter, and the chart doesn't pretend so. The share in the summary is the one that the causes really reach, such as 85%.",
    },
    {
      id: "other",
      title: "All others",
      text: "The bar of all others is always the last, also when it is the largest, because a place further up would make a cause of it. Its name says how many are in it. If your data already has a row with that name, that row goes into it. Other rows with the same name aren't joined, as they are mostly a mistake in the data. A cause that is picked comes back by its name through `onValueChange`, and the bar of all others as `otherLabel`.",
    },
    {
      id: "line-key",
      title: "Switching the line off",
      text: 'With `legend="toggle"` people can hide the bars or the line. In `hiddenSeries` the bars have the name of `valueKey`, and the line is `running-share`.',
    },
    layoutNote(
      "A Pareto Chart is 16rem tall, or 10 and 24rem with `size`, and a horizontal one as high as its bars need. Pass `className` to change that, such as `h-80`.",
      "The plot doesn't mirror in a right-to-left page, so the bars, axes and arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the plot, at the largest cause, or at the one you left." },
    ...chartKeyboard.slice(1),
  ],
  accessibility: `${chartAccessibility} The table has each cause with its value, its share and the running share, from the largest down, and the summary says how many causes reach the threshold.`,
  motion: chartFrameMotion,
} as const satisfies Item;
