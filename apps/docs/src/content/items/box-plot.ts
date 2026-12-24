import type { BoxPlotOwnProps, BoxPlotSplit, BoxPlotStats } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartAccessibility, chartBaseRows, chartFrameMotion } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const { guide: _guide, idKey: _idKey, ...baseRows } = chartBaseRows;

const boxPlotProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each value, in any order. The chart gathers the rows of a group itself. Or pass stats.",
  },
  index: { type: "LabelKey<T>", description: "The field that names the group of a row." },
  valueKey: {
    type: "NumericKey<T>",
    description: "The field with the value. Rows without one are left out.",
  },
  split: {
    type: "BoxPlotSplit",
    description:
      "Draws two or three boxes in each group, such as before and after: the field that tells them apart, and what it holds.",
  },
  stats: {
    type: "BoxPlotStats[]",
    description:
      "In place of data, index and valueKey: the numbers of each box, already worked out. They are drawn as they are.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description: "horizontal has the groups below each other, for long names.",
  },
  whiskers: {
    type: '"tukey" | "range"',
    default: '"tukey"',
    description:
      "tukey ends them at the last values within one and a half boxes of the box, range at the smallest and the largest value.",
  },
  outliers: {
    type: "boolean",
    default: "true",
    description:
      "Draws the values beyond the whiskers. Those that aren't drawn are counted in the summary, and the axis then fits the whiskers.",
  },
  points: {
    type: '"none" | "all"',
    default: '"none"',
    description: "Draws every value beside its box. It needs data.",
  },
  mean: { type: "boolean", default: "false", description: "Adds the mean as a diamond." },
  notch: {
    type: "boolean",
    default: "false",
    description:
      "Cuts in the box at the median, as far as that is uncertain. With stats it needs a count.",
  },
  width: {
    type: '"equal" | "count"',
    default: '"equal"',
    description:
      "count makes the boxes of groups with more values wider: with four times as many, twice as wide.",
  },
  baseline: {
    type: '"data" | "zero"',
    default: '"data"',
    description: "Whether the value axis fits the values or begins at zero.",
  },
  color: {
    type: "string",
    default: "var(--chart-1)",
    description:
      "Any CSS colour for the boxes of a chart without split, at 3:1 against the surface it sits on.",
  },
  ...baseRows,
  label: {
    type: "string",
    description:
      "Accessible name of the chart, and of its keyboard slider and table. The summary begins with it.",
  },
  text: {
    type: "Partial<BoxPlotText>",
    description:
      "The words the chart writes itself, for another language: median, middleHalf, whiskers, outliers, mean, values, measured, and the sentences of the summary.",
  },
} satisfies PropDocs<BoxPlotOwnProps>;

export default {
  kind: "chart",
  id: "box-plot",
  title: "Box Plot",
  description: "Compares how groups are spread: middle, middle half, whiskers and outliers.",
  category: "charts",
  keywords: ["box and whisker", "quartiles", "median", "outliers", "distribution", "spread"],
  imports: ["BoxPlot"],
  usage:
    'export function Deliveries() {\n  const parcels = [\n    { region: "North", hours: 18 },\n    { region: "North", hours: 24 },\n    { region: "North", hours: 26 },\n    { region: "North", hours: 31 },\n    { region: "North", hours: 58 },\n  ];\n\n  return (\n    <BoxPlot data={parcels} index="region" valueKey="hours" label="Delivery time by region" />\n  );\n}',
  examples: [
    "box-plot-basic",
    "box-plot-split",
    "box-plot-points",
    "box-plot-stats",
    "box-plot-few",
  ],
  props: [
    { component: "BoxPlot", rows: boxPlotProps, inherits: renderNote("figure") },
    {
      component: "BoxPlotSplit",
      rows: {
        key: {
          type: "LabelKey<T>",
          description: "The field that says which of a group's boxes a row belongs to.",
        },
        series: {
          type: "{ key: string; label: string; color?: string }[]",
          description:
            "The boxes, in their order. key is what that field holds; rows with anything else are left out.",
        },
      } satisfies PropDocs<BoxPlotSplit>,
    },
    {
      component: "BoxPlotStats",
      rows: {
        label: { type: "string", description: "The name of the group." },
        low: { type: "number", description: "Where the lower whisker ends." },
        q1: { type: "number", description: "A quarter of the values are at or below it." },
        median: { type: "number", description: "The value in the middle." },
        q3: { type: "number", description: "Three quarters of the values are at or below it." },
        high: { type: "number", description: "Where the upper whisker ends." },
        outliers: { type: "number[]", description: "The values beyond the whiskers." },
        mean: { type: "number", description: "Shows with mean." },
        count: {
          type: "number",
          description: 'How many values there were. A notch and width="count" need it.',
        },
      } satisfies PropDocs<BoxPlotStats>,
    },
  ],
  variants: {
    axes: {
      orientation: ["vertical", "horizontal"],
      points: ["none", "all"],
      whiskers: ["tukey", "range"],
      notch: ["without", "with"],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "how-to-read",
      title: "How to read it",
      text: "Not everybody knows a box plot. A sentence beside it helps, such as: the line in a box is the middle value, half of all values lie within the box, the thin lines reach to the usual lowest and highest, and each ring is an unusual one.",
    },
    {
      id: "whiskers",
      title: "Where the whiskers end",
      text: 'With `whiskers="tukey"` a whisker ends at the last value that was measured within one and a half boxes, and not at that distance itself, where there may be none. Quartiles lie on a straight line between two values, the method that spreadsheets call inclusive. Another program may use another method, and then its boxes differ a little in small groups.',
    },
    {
      id: "small-groups",
      title: "Small groups",
      text: 'A group with fewer than five values has no box, which would pretend to know more than it does: its values are drawn themselves, with a line at the median. A group whose values are all the same is a line. A box hides whether there are two groups in one, so look at the values with `points="all"` before you trust it.',
    },
    {
      id: "stats",
      title: "Numbers from a database",
      text: "With `stats` nothing is worked out in the browser. The five numbers of a box have to go up from `low` to `high`; a box where they don't isn't drawn, and the summary names it.",
    },
    {
      id: "picked",
      title: "Which box was picked",
      text: "`onValueChange` gives the name of the group, and with `split` the name and the key of the box with a slash between them, such as `North/after`.",
    },
    layoutNote(
      "A Box Plot is 16rem tall, or 10 and 24rem with `size`, and a horizontal one as high as its groups need. Pass `className` to change that, such as `h-80`.",
      "The plot doesn't mirror in a right-to-left page, so the boxes, axes and arrow keys follow the screen, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the plot, at the first box, or at the one you left." },
    {
      keys: "Arrow Left or Arrow Right",
      action:
        "Moves to the box of the same series in the next group, or to the one nearest to it. In a horizontal chart between the boxes of a group.",
    },
    {
      keys: "Arrow Up or Arrow Down",
      action: "Moves between the boxes of a group. In a horizontal chart to the next group.",
    },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the boxes." },
    { keys: "Home or End", action: "Moves to the first or the last box." },
    { keys: "Enter or Space", action: "Picks the box, in a chart whose boxes can be picked." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility: `${chartAccessibility} The slider reads a box with its median, middle half, whiskers, outliers and number of values, and the table has a column for each. In forced colours the boxes of a group differ by the dash of their edge.`,
  motion: chartFrameMotion,
} as const satisfies Item;
