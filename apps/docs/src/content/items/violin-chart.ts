import type { ViolinChartOwnProps, ViolinChartSplit } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartAccessibility, chartBaseRows, chartKeyboard } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

// Its rows are the groups, which have a name each.
const { idKey, ...baseRows } = chartBaseRows;

const violinChartProps = {
  data: { type: "readonly T[]", description: "One row for each measured value, in any order." },
  index: {
    type: "LabelKey<T>",
    description:
      "The field that says which group a row belongs to. Groups come in the order in which they first appear.",
  },
  valueKey: { type: "NumericKey<T>", description: "The field with the values." },
  split: {
    type: "{ key, series: [ChartSeries, ChartSeries] }",
    description: "Two groups in one violin, half and half, each with its own median.",
  },
  inner: {
    type: '"box" | "quartiles" | "points" | "none"',
    default: '"box"',
    description:
      "What stands in a violin: its middle half with the median, dashed lines at the quartiles, a dot for each value, or nothing.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description:
      "horizontal has the groups below each other, with room for long names. The chart is then as high as its groups need.",
  },
  bandwidth: {
    type: 'number | "auto"',
    default: '"auto"',
    description: "The width of smoothing in the unit of the values. All violins share one.",
  },
  min: {
    type: "number",
    description:
      "A limit that no value can pass, such as 0 for a time. Without one a violin ends at its lowest value. Values beyond a limit are left out.",
  },
  max: { type: "number", description: "The same at the upper end, such as 100 for a percentage." },
  normalize: {
    type: '"width" | "area" | "count"',
    default: '"width"',
    description:
      "All equally wide, all of the same area, or an area that follows how many values a group has, which the summary then says.",
  },
  half: {
    type: "boolean",
    default: "false",
    description:
      "Draws one half of each violin, the box in the middle and each value on the other side. Not with split.",
  },
  color: {
    type: "string",
    default: "var(--chart-1)",
    description: "The colour of violins that aren't split. Any CSS colour.",
  },
  valueLabel: {
    type: "string",
    default: "the field's name",
    description: "What the values are, in a legend of a chart that isn't split.",
  },
  middleLabel: {
    type: "string",
    default: '"Middle half"',
    description:
      "The name of the middle half of the values, from the lower to the upper quartile, in the tooltip and the table.",
  },
  countNote: {
    type: "string",
    description: 'The sentence of the summary with normalize="count".',
  },
  groupText: {
    type: "(facts: GroupFacts) => string",
    description:
      "The sentence about a group in the summary. By default how many values it has, its median and its middle half. The facts are label, count, countText, median, low, high, min and max.",
  },
  ...baseRows,
} satisfies PropDocs<ViolinChartOwnProps>;

const splitRows = {
  key: { type: "LabelKey<T>", description: "The field that tells the two halves apart." },
  series: {
    type: "[ChartSeries, ChartSeries]",
    description:
      "Its two values as key, each with a label and a color if you like. The left half, or the upper one, comes first.",
  },
} satisfies PropDocs<ViolinChartSplit>;

export default {
  kind: "chart",
  id: "violin-chart",
  title: "Violin Chart",
  description: "Shows the full shape of each group's spread, with its median and middle half.",
  category: "charts",
  keywords: ["distribution", "raincloud", "box plot", "kernel density", "spread", "quartiles"],
  imports: ["ViolinChart"],
  usage:
    'export function Times({ requests }: { requests: { region: string; ms: number }[] }) {\n  return (\n    <ViolinChart\n      data={requests}\n      index="region"\n      valueKey="ms"\n      format={{ style: "unit", unit: "millisecond" }}\n      label="Response times by region"\n    />\n  );\n}',
  examples: [
    "violin-chart-basic",
    "violin-chart-split",
    "violin-chart-half",
    "violin-chart-horizontal",
  ],
  props: [
    { component: "ViolinChart", rows: violinChartProps, inherits: renderNote("figure") },
    { component: "ViolinChart split", rows: splitRows },
  ],
  variants: {
    axes: {
      inner: ["box", "quartiles", "points", "none"],
      shape: ["full", "split", "half"],
      orientation: ["vertical", "horizontal"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { shape: ["half"], inner: ["points"] },
        why: "Half a violin has its values on the other side already.",
      },
    ],
  },
  notes: [
    {
      id: "ends",
      title: "Where a violin ends",
      text: "At its lowest and its highest value. Many charts let the smooth shape run on beyond them, and then show times below zero or marks above 100%. If your values have a hard limit, pass `min` or `max`: the shape may then run up to it, and what would lie beyond is folded back inside.",
    },
    {
      id: "few-values",
      title: "Few values",
      text: 'A shape from a handful of values says more than they do. A group with fewer than ten shows each value and the median, and one whose values are all the same is a line across. All violins are smoothed by one width, or a rough one would stand beside a smooth one. With equal widths a group of ten looks as weighty as one of a thousand: `normalize="count"` lets it look small.',
    },
    {
      id: "narrow",
      title: "Many groups in a narrow place",
      text: 'Where a group has less than 3rem, the dots inside it go, and under 1.5rem the box becomes a line at the median. With long names or many groups choose `orientation="horizontal"`, which grows downwards.',
    },
    layoutNote(
      "A Violin Chart is 16rem tall, or 10 and 24rem with `size`; a horizontal one takes 4rem for each group, or 3 and 5.5. Pass `className` to change that, such as `h-80`.",
      "The plot doesn't mirror in a right-to-left page, so the violins, the axes and the arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} The slider reads the median, the middle half, the lowest and the highest value of a group and how many it has, and the table lists the same for all. The halves of a split violin differ by how full they are and by their side, besides colour.`,
  motion:
    'With animate="enter" the violins draw themselves in once when they are first seen. New data shows at once, because a shape that is worked out anew has no points that could glide. With reduced motion nothing moves. The tooltip follows the pointer at once.',
  size: {
    limit: 3_700,
    why: "Whole, split and half violins, with a box, quartiles or points in them and in both directions, share one shape and one set of words.",
  },
} as const satisfies Item;
