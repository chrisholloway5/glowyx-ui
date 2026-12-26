import type { ChartSelectionArea, ChartSelectionBoxProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const boxProps = {
  axis: {
    type: '"both" | "index" | "value"',
    default: '"both"',
    description:
      'What the box limits. With "index" or "value" it goes from edge to edge along the other axis. Bars and lines take "index".',
  },
  boxed: {
    type: "ChartSelectionBoxValue | null",
    description: "The box when you hold it, in the units of the axes. Null is none.",
  },
  defaultBoxed: {
    type: "ChartSelectionBoxValue | null",
    default: "null",
    description: "The box to begin with.",
  },
  onBoxedChange: {
    type: "(box, rows) => void",
    description:
      "Called with the box and the numbers of the rows in it: while it is drawn, moved or cleared, when other data has other rows in it, and once at the start for a box that is already there. Both are empty, null and [], for a box that is drawn around nothing.",
  },
  mode: {
    type: '"replace" | "add"',
    default: '"replace"',
    description:
      'What a second box does. With "add" the earlier ones stay while Shift is held or the plus is pressed.',
  },
  toolbar: {
    type: "boolean",
    default: "true",
    description:
      "The Select button above the plot, with the count. Without it nobody can draw by touch.",
  },
  selectLabel: { type: "string", default: '"Select"', description: "On that button." },
  addLabel: {
    type: "string",
    default: '"Add to selection"',
    description: "Names the plus for screen readers.",
  },
  clearLabel: {
    type: "string",
    default: '"Clear selection"',
    description: "Names the cross beside the box for screen readers.",
  },
  countText: {
    type: "string",
    default: '"{count} of {total} selected"',
    description: "How many rows are in the box, above the plot and for screen readers.",
  },
  rowText: {
    type: "string",
    default: '"in the selection"',
    description: "What the chart's slider says after the values of a row that is in the box.",
  },
} satisfies PropDocs<ChartSelectionBoxProps>;

const areaRows = {
  from: {
    type: "number",
    description:
      "Where it begins on the index axis: a number, milliseconds since 1970 on an axis of times, or the number of the first row on one of names.",
  },
  to: { type: "number", description: "Where it ends. On an axis of names that row is in it." },
  low: { type: "number", description: "The smallest value." },
  high: { type: "number", description: "The largest value." },
} satisfies PropDocs<ChartSelectionArea>;

export default {
  kind: "chart",
  id: "chart-selection-box",
  title: "Chart Selection Box",
  description: "Draw a box over a chart to pick many points or bars at once, to filter the rest.",
  category: "charts",
  keywords: ["brush", "lasso", "cross filter", "rubber band", "select range", "marquee"],
  imports: ["AreaChart", "ChartSelectionBox"],
  usage:
    'const weeks = [\n  { week: "W1", orders: 42 },\n  { week: "W2", orders: 58 },\n  { week: "W3", orders: 51 },\n];\n\nexport function Orders() {\n  return (\n    <AreaChart data={weeks} index="week" series={[{ key: "orders", label: "Orders" }]} label="Orders by week">\n      <ChartSelectionBox axis="index" onBoxedChange={(_, rows) => console.log(rows)} />\n    </AreaChart>\n  );\n}',
  clientUsage: true,
  examples: [
    "chart-selection-box-basic",
    "chart-selection-box-period",
    "chart-selection-box-saved",
    "chart-selection-box-add",
    "chart-selection-box-filter",
  ],
  props: [
    { component: "ChartSelectionBox", rows: boxProps },
    { component: "ChartSelectionBox boxed", rows: areaRows },
  ],
  variants: {
    axes: {
      axis: ["both", "index", "value"],
      mode: ["replace", "add"],
      state: ["none", "selected"],
    },
    except: [
      {
        when: { state: ["none"], axis: ["index", "value"] },
        why: "Without a box the axes look alike.",
      },
    ],
  },
  notes: [
    {
      id: "in-a-chart",
      title: "In a chart",
      text: "Put it inside a chart that takes children, such as `AreaChart`, or in a `ChartFrame` after its `ChartPlot`. A row is in the box when the end of one of its bars, a point of its lines or its mark is. A click without a drag still picks one point. The rows are counted as the chart has them: in one that sorts or gathers its data, such as `ParetoChart`, they are the numbers of its bars.",
    },
    {
      id: "saved",
      title: "The box as data",
      text: "`boxed` is plain numbers in the units of the axes, so it fits into an address, a database or a query. A side that is left out has no limit. New data keeps the box where it is and works out the rows again, also when none is left in it.",
    },
    {
      id: "with-zoom",
      title: "With zoom",
      text: "In a chart that can be zoomed, dragging moves the plot until Select is pressed, and draws from then on.",
    },
  ],
  keyboard: [
    {
      keys: "Shift + arrow keys",
      action:
        "Draws a box from the current point, one row further each time, or one tick in a chart with more than 60 rows.",
    },
    { keys: "Enter", action: "Ends the box." },
    {
      keys: "Escape",
      action:
        "Takes back a box that is being drawn. Otherwise it hides the tooltip first, and then clears the box.",
    },
  ],
  accessibility:
    "Nothing needs dragging: with Select pressed two clicks or taps set two corners, and the keyboard draws from the chart's slider. The count is announced once it rests, it stands in the chart's summary, and the slider says of each row whether it is in the box. What is outside pales, and the box has an edge, so nothing hangs on colour alone.",
  size: {
    limit: 3_300,
    why: "It draws a box by mouse, touch and keyboard, and words what is in it.",
  },
  variables: [
    {
      name: "--glowyx-chart-selection-box-fill",
      type: "color",
      default: "var(--primary)",
      description: "The box: its edge, its grips, its light, and a tenth of it for the ground.",
      part: [
        "chart-frame-selection-box",
        "chart-frame-selection-grip",
        "area-chart-selection-box",
        "area-chart-selection-grip",
      ],
    },
  ],
} as const satisfies Item;
