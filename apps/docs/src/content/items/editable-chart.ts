import type { EditableChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows, chartDataRows, chartFrameMotion } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const {
  value: _value,
  defaultValue: _defaultValue,
  onValueChange: _onValueChange,
  hiddenSeries: _hiddenSeries,
  defaultHiddenSeries: _defaultHiddenSeries,
  onHiddenSeriesChange: _onHiddenSeriesChange,
  legend: _legend,
  guide: _guide,
  ...baseRows
} = chartBaseRows;

const editableChartProps = {
  data: { type: "readonly T[]", description: "One row for each value." },
  index: chartDataRows.index,
  valueKey: {
    type: "NumericKey<T>",
    description: "The field with the values to begin with. One that is missing starts empty.",
  },
  value: {
    type: "readonly (number | null)[]",
    description:
      "One number for each row, in the order of data, when you hold them. null is a row without a value yet.",
  },
  defaultValue: {
    type: "readonly (number | null)[]",
    default: "the field valueKey",
    description: "The values to begin with, and those that a form's reset brings back.",
  },
  onValueChange: {
    type: "(value, { row }) => void",
    description:
      "Called with all values at each change, also while one is dragged. row is the place in data of the one that was changed.",
  },
  onValueCommitted: {
    type: "(value, { row }) => void",
    description: "Called when a value is let go of, typed, or moved by a key: the moment to save.",
  },
  variant: {
    type: '"line" | "bar"',
    default: '"line"',
    description: "A line with a handle at each row, or bars with a grip at their ends.",
  },
  step: {
    type: "number",
    default: "1",
    description: "What an arrow key adds, and where a dragged value lands, counted from min.",
  },
  min: {
    type: "number",
    default: "0",
    description:
      "The lowest value one can set. A line's axis begins there, while bars always stand on zero.",
  },
  max: {
    type: "number",
    description:
      "The highest value one can set. Without one a drag goes up to the end of the axis, which grows after it, and the keys go on.",
  },
  locked: {
    type: "string[]",
    default: "[]",
    description: "The rows that keep their value, by their text in the index field.",
  },
  keepTotal: {
    type: "boolean",
    default: "false",
    description:
      "Whether the other rows that aren't locked give way in proportion to their size, so that the sum stays. The sum is written below the chart.",
  },
  compare: {
    type: "{ key: NumericKey<T>; label: string }",
    description:
      "The field with values to compare with, such as last year's, drawn in grey. The tooltip has the difference.",
  },
  valueLabel: {
    type: "string",
    default: '"Value"',
    description: "The name of the values in the legend, the tooltip and the table.",
  },
  color: {
    type: "string",
    default: "var(--chart-1)",
    description: "Any CSS colour for the line or the bars.",
  },
  curve: {
    type: '"linear" | "smooth" | "step"',
    default: '"linear"',
    description: "How the line goes from one value to the next.",
  },
  indexScale: chartDataRows.indexScale,
  legend: {
    type: "boolean",
    default: "with compare",
    description: "Shows the names of the values and of those they are compared with.",
  },
  name: {
    type: "string",
    description:
      "The name in a form's data, which gets one entry for each row in their order, and an empty text where there is no value.",
  },
  form: { type: "string", description: "The id of a form that isn't around the chart." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Whether the values can neither be reached nor sent.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Whether the values can be reached, read and sent, but not changed.",
  },
  lockedLabel: {
    type: "string",
    default: '"locked"',
    description: "What a screen reader says after the value of a locked row.",
  },
  totalText: {
    type: "(total) => string",
    default: "Total stays 1,200",
    description: "The line below the chart with keepTotal. total is written in your format.",
  },
  ...baseRows,
} satisfies PropDocs<EditableChartOwnProps>;

export default {
  kind: "chart",
  id: "editable-chart",
  title: "Editable Chart",
  description: "A line or bars whose values people set by dragging, with the keys or by typing.",
  category: "charts",
  size: {
    limit: 5_500,
    why: "A slider for each value, dragging with a mouse and with a finger, a field for exact numbers and the form data are all its own; only the drawing comes from the other charts.",
  },
  keywords: [
    "draggable chart",
    "drag points",
    "forecast editor",
    "budget planner",
    "chart input",
    "what if",
  ],
  imports: ["EditableChart"],
  clientUsage: true,
  usage:
    'export function Forecast() {\n  const months = [\n    { month: "Jan", orders: 120 },\n    { month: "Feb", orders: 135 },\n    { month: "Mar", orders: 160 },\n  ];\n\n  return (\n    <EditableChart\n      data={months}\n      index="month"\n      valueKey="orders"\n      valueLabel="Orders"\n      step={5}\n      onValueCommitted={(orders) => console.log(orders)}\n      label="Planned orders by month"\n    />\n  );\n}',
  examples: [
    "editable-chart-basic",
    "editable-chart-total",
    "editable-chart-compare",
    "editable-chart-form",
    "editable-chart-curve",
  ],
  props: [{ component: "EditableChart", rows: editableChartProps, inherits: renderNote("figure") }],
  variants: {
    axes: {
      variant: ["line", "bar"],
      state: ["default", "locked", "read-only", "disabled"],
      compare: ["without", "with"],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "dragging",
      title: "Dragging",
      text: "Press anywhere in a row's column and move up or down. A drag changes only the value it began on, however far it strays sideways, and the axis stands still until it ends. Escape puts everything back as it was. A finger on a handle takes it at once; elsewhere it has to rest for a third of a second, so that the page still scrolls. A press on a handle that doesn't move it opens a small field for an exact number.",
    },
    {
      id: "total",
      title: "Keeping the total",
      text: "With `keepTotal` a change is taken from the other rows, or given to them, in whole steps and by their size, and the sum stays exactly the same. Rows in `locked` keep their value. When the others have nothing left to give, or are all at `max`, the value stops there. A typed number moves by whole steps too, so it may land beside what was typed.",
    },
    {
      id: "saving",
      title: "Saving",
      text: "`onValueChange` runs many times during a drag, so use it for what is on the page, and `onValueCommitted` for what goes to a server. A drag ended with Escape calls `onValueChange` with the old values, and `onValueCommitted` not at all. In a form, `name` sends one entry for each row. Once somebody has changed a value the chart keeps its own list, so give it another `key` when `data` becomes that of another plan, or hold `value` yourself.",
    },
    layoutNote(
      "An Editable Chart is 16rem tall, or 10 and 24rem with `size`; pass `className` to change that, such as `h-80`. Handles need about 2rem of width each to be hit with a finger: for many rows on a phone, pass `rowWidth`, and the plot scrolls sideways.",
      "The plot doesn't mirror in a right-to-left page, while the tooltip and the table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the next value. Each one is a slider." },
    { keys: "Arrow Up or Arrow Right", action: "Adds a step." },
    { keys: "Arrow Down or Arrow Left", action: "Takes a step off." },
    { keys: "Page Up or Page Down", action: "Adds or takes off ten steps." },
    {
      keys: "Home or End",
      action: "Goes to the lowest or to the highest value; without max to the end of the axis.",
    },
    { keys: "Enter", action: "Opens a field for an exact number, and there takes it over." },
    {
      keys: "Escape",
      action: "Puts a value back while it is dragged, and closes the field without a change.",
    },
  ],
  accessibility:
    "The chart is a figure named by label, and holds a group of the same name with a native slider for each row, named by the row and read with its formatted value. Locked and read-only values can be reached and are said to be so. With keepTotal the group is described by the line that says the total stays. Nobody has to drag: the keys and the typed field reach every value. A table of all values follows for screen readers, and forced colours and print keep the marks.",
  motion: `${chartFrameMotion} While a value is dragged nothing glides: it is where the pointer is.`,
  variables: [
    {
      name: "--glowyx-editable-chart-handle-size",
      default: "0.75rem",
      description: "How large the handle of a line's point is.",
      part: "editable-chart-handle",
    },
  ],
} as const satisfies Item;
