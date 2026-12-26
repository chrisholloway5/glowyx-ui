import type { SmallMultiplesOwnProps, SmallMultiplesSeries } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows, chartDataRows, chartFrameMotion } from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const {
  tooltip: _tooltip,
  rowWidth: _rowWidth,
  idKey: _idKey,
  legendPlacement: _legendPlacement,
  valueAxis: _valueAxis,
  ...baseRows
} = chartBaseRows;

const smallMultiplesProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each place on the index axis in each group, in any order. Of two rows of a group at one place the later one counts.",
  },
  index: chartDataRows.index,
  groupKey: {
    type: "LabelKey<T>",
    description: "The field that splits the rows: each of its values gets a panel.",
  },
  series: {
    type: "SmallMultiplesSeries[]",
    description:
      "The number fields that each panel draws, mostly one. In TypeScript, write as const after a list you keep in a constant.",
  },
  chart: {
    type: '"line" | "area" | "bar" | "step" | "points"',
    default: '"line"',
    description: "What each panel draws.",
  },
  scale: {
    type: '"shared" | "own"',
    default: '"shared"',
    description:
      "One value axis for all panels, or for each its own, which shows the shape of small groups. The chart then says that the scales differ.",
  },
  baseline: {
    type: '"zero" | "data"',
    default: '"zero"',
    description:
      "Whether the value axis has zero, or fits the data. Bars and areas always have zero.",
  },
  order: {
    type: '"given" | "name" | "last" | "change"',
    default: '"given"',
    description:
      "As the data has the groups, by name, the largest last value first, or the largest rise from the first value to the last first. The last two go by the first series.",
  },
  columns: {
    type: 'number | "auto"',
    default: '"auto"',
    description:
      "At most so many panels side by side. Fewer where they would get narrower than minWidth. auto is at most 8.",
  },
  minWidth: {
    type: "string",
    default: '"10rem"',
    description: "The least width of a panel, as a CSS length.",
  },
  max: {
    type: "number",
    default: "24",
    description:
      "So many panels show, and a button brings as many again. The scale and the table count all of them from the start.",
  },
  ghost: {
    type: "boolean",
    default: "false",
    description:
      "Draws the first series of all other groups in grey behind each. Only on a shared scale.",
  },
  reference: {
    type: "string",
    description:
      "The name of a group whose first series stands in every panel as a dashed line, such as the average. It has no panel of its own.",
  },
  indexScale: chartDataRows.indexScale,
  valueAxis: {
    type: "{ title, ticks, hidden, reverse }",
    description:
      "The numbers of the values. On a shared scale they stand beside the first panel of each row. They are on the Chart Axis page.",
  },
  moreLabel: {
    type: "(count) => string",
    default: "Show {count} more",
    description: "The button below, while there are more groups than max.",
  },
  fewerLabel: {
    type: "string",
    default: '"Show fewer"',
    description: "The same button when all of them show.",
  },
  ownScaleLabel: {
    type: "string",
    default: '"Scales differ"',
    description: "Stands above panels that each have their own scale.",
  },
  ghostLabel: {
    type: "string",
    default: '"All others"',
    description: "Names the grey lines in the legend.",
  },
  ...baseRows,
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Plots of 4, 6 or 9rem each, with fewer or more ticks.",
  },
  legend: {
    type: 'boolean | "toggle"',
    default: "more than one line in a panel",
    description:
      'Names the series, the reference and the grey lines. With "toggle" each series is a button that hides or shows it in every panel. The reference and the grey lines go with the first one.',
  },
  indexAxis: {
    type: "ChartIndexAxisProps",
    default: '{ labels: "ends" }',
    description:
      "The names of the rows, below the last panel of each column: the first and the last, unless you ask for more. They are on the Chart Axis page.",
  },
  value: {
    type: "string | null",
    description:
      "The name of the picked group, when you hold it. With it, with defaultValue or with onValueChange, a click, a tap or Enter picks a panel.",
  },
  defaultValue: { type: "string | null", description: "The group that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the group that was picked, and with null when it is pressed again.",
  },
} satisfies PropDocs<SmallMultiplesOwnProps>;

export default {
  kind: "chart",
  id: "small-multiples",
  title: "Small Multiples",
  description: "The same small chart once for each group, on shared axes, for honest comparison.",
  category: "charts",
  keywords: ["trellis chart", "facet", "panel chart", "lattice", "grid of charts", "many lines"],
  imports: ["SmallMultiples"],
  usage:
    'export function OrdersByCity() {\n  const orders = [\n    { city: "Leeds", month: "Jan", count: 42 },\n    { city: "Leeds", month: "Feb", count: 51 },\n    { city: "York", month: "Jan", count: 28 },\n    { city: "York", month: "Feb", count: 24 },\n  ];\n\n  return (\n    <SmallMultiples\n      data={orders}\n      index="month"\n      groupKey="city"\n      series={[{ key: "count", label: "Orders" }]}\n      label="Orders by city"\n    />\n  );\n}',
  examples: [
    "small-multiples-basic",
    "small-multiples-ghost",
    "small-multiples-change",
    "small-multiples-reference",
    "small-multiples-pick",
  ],
  props: [
    { component: "SmallMultiples", rows: smallMultiplesProps, inherits: renderNote("figure") },
    {
      component: "SmallMultiples series",
      rows: chartSeriesRows satisfies PropDocs<SmallMultiplesSeries>,
    },
  ],
  variants: {
    axes: {
      chart: ["line", "area", "bar", "step", "points"],
      scale: ["shared", "own"],
      ghost: ["without", "with"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { scale: ["own"], ghost: ["with"] },
        why: "The lines of other groups have no place on a scale that isn't theirs.",
      },
    ],
  },
  notes: [
    {
      id: "when",
      title: "When to use it",
      text: "A Line Chart with more than about five lines is a knot. Here each group has a plot of its own, and since all stand on the same axes, a line that is twice as high is twice as much. With `ghost` each panel also shows where its group stands among the others, and with `reference` how it does against one of them.",
    },
    {
      id: "scales",
      title: "Shared scales and own scales",
      text: 'One large group flattens the small ones on a shared scale. `scale="own"` shows the shape of each, but heights can no longer be compared from panel to panel, so the chart writes "Scales differ" above them and each panel has its own numbers. For the same reason `ghost` does nothing there.',
    },
    {
      id: "missing-rows",
      title: "Groups with missing rows",
      text: "All panels have the same index axis: every place that any group has. A group without a row there has a gap, and never a line that is stretched over it.",
    },
    layoutNote(
      "The chart is as high as its panels: change the height of a plot with `size`, and how many stand side by side with `minWidth` and `columns`. As many fit into a row as leave each panel its `minWidth`.",
      "Neither the plots nor their places mirror in a right-to-left page: the first panel stands at the left, beside the numbers, while names, legend and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the chart, at the latest row, or at the one you left." },
    {
      keys: "Arrow Right or Arrow Left",
      action: "Moves to the next or previous row in all panels.",
    },
    { keys: "Arrow Down or Arrow Up", action: "Moves to the next or previous panel." },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the rows." },
    { keys: "Home or End", action: "Moves to the first or the last row." },
    { keys: "Enter or Space", action: "Picks the panel, in a chart whose panels can be picked." },
    { keys: "Escape", action: "Goes back to the latest values." },
  ],
  accessibility:
    "The chart is a figure named by label. Its panels are a list of figures, each named by its group and described in a sentence. All of them are one stop in the Tab order, a slider that reads the value of a row, and names the group when it changes. One table with a column for each group follows for screen readers, also of the groups that don't show yet. On a touch screen the names of panels that can be picked are buttons.",
  motion: chartFrameMotion,
  size: {
    limit: 5_500,
    why: "It draws the plot of a chart many times over, where others hand one to ChartPlot: a view of the scales for each panel, axes only at the edges, a cursor that walks rows and panels, the lines of the others and a reference.",
  },
  variables: [
    {
      name: "--glowyx-small-multiples-height",
      default: "6rem",
      description: "How high each small chart is.",
      part: "small-multiples-plot",
    },
  ],
} as const satisfies Item;
