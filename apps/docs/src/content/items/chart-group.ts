import type { ChartGroupOwnProps, UseChartGroupReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const groupRows = {
  sync: {
    type: '("cursor" | "range" | "series" | "scale")[]',
    default: '["cursor", "range", "series"]',
    description:
      "What the charts share: the row one is on, the part of the axis that shows, the series that are switched off, and one value axis for all.",
  },
  tooltip: {
    type: '"active" | "each"',
    default: '"active"',
    description: "Whether only the chart in use shows its tooltip, or each chart its own.",
  },
  align: {
    type: "boolean",
    default: "true",
    description:
      "Gives every chart the room of the widest value axis, so that the same day stands below the same day.",
  },
  range: {
    type: "[from: number, to: number] | null",
    description:
      "The part of the index axis that all charts show, when you hold it: row numbers from 0, milliseconds on a time axis, or numbers. null shows all.",
  },
  defaultRange: {
    type: "[from: number, to: number] | null",
    default: "null",
    description: "The part that shows to begin with.",
  },
  onRangeChange: {
    type: "(range) => void",
    description: "Called when a zoom or a brush in one of the charts asks for another part.",
  },
  hiddenSeries: {
    type: "string[]",
    description: "The keys of the series that are switched off in every chart, when you hold them.",
  },
  defaultHiddenSeries: {
    type: "string[]",
    default: "[]",
    description: "The keys that are switched off to begin with.",
  },
  onHiddenSeriesChange: {
    type: "(keys) => void",
    description: "Called with the keys that a legend wants switched off.",
  },
  label: {
    type: "string",
    description:
      "Names the charts as a group for screen readers. Without it the group is a plain div.",
  },
} satisfies PropDocs<ChartGroupOwnProps>;

const answerRows = {
  index: {
    type: "string | number | null",
    description:
      'The row that a chart is on: its text in the index field, also where that is a number ("25"), or milliseconds on a time axis. null while none is.',
  },
  setIndex: {
    type: "(index) => void",
    description: "Puts the charts on a row, and with null takes it back.",
  },
  range: {
    type: "[from: number, to: number] | null",
    description: "The part of the index axis that shows.",
  },
  setRange: { type: "(range) => void", description: "Shows another part in all charts." },
  hiddenSeries: { type: "string[]", description: "The keys of the series that are switched off." },
  setHiddenSeries: { type: "(keys) => void", description: "Switches series off in all charts." },
} satisfies PropDocs<UseChartGroupReturn>;

export default {
  kind: "chart",
  id: "chart-group",
  title: "Chart Group",
  description: "Ties several charts together: one cursor, one range, one legend, one scale.",
  category: "charts",
  keywords: ["synchronized charts", "linked charts", "shared cursor", "crosshair", "dashboard"],
  imports: ["AreaChart", "ChartGroup"],
  usage:
    'export function Shop() {\n  const days = [\n    { day: "Mon", visits: 820, orders: 31 },\n    { day: "Tue", visits: 760, orders: 28 },\n    { day: "Wed", visits: 910, orders: 40 },\n  ];\n\n  return (\n    <ChartGroup className="grid gap-6">\n      <AreaChart\n        data={days}\n        index="day"\n        series={[{ key: "visits", label: "Visits" }]}\n        size="sm"\n        label="Visits"\n        showLabel\n      />\n      <AreaChart\n        data={days}\n        index="day"\n        series={[{ key: "orders", label: "Orders" }]}\n        size="sm"\n        label="Orders"\n        showLabel\n      />\n    </ChartGroup>\n  );\n}',
  examples: [
    "chart-group-basic",
    "chart-group-legend",
    "chart-group-days-and-hours",
    "chart-group-zoom",
    "chart-group-list",
    "chart-group-scale",
  ],
  props: [
    { component: "ChartGroup", rows: groupRows, inherits: renderNote("div") },
    { component: "useChartGroup", rows: answerRows },
  ],
  variants: null,
  notes: [
    {
      id: "in-a-chart",
      title: "In a chart",
      text: "A chart on a Chart Frame, such as Area Chart, joins the group around it by itself. `group={false}` on a chart keeps it out. Of groups in each other the inner one is on its own.",
    },
    {
      id: "rows-that-meet",
      title: "Rows that meet",
      text: 'Charts are matched by the value on their index axis and never by row number. With `indexScale="time"` a chart by the hour and one by the day meet at midnight, and in between the days show no line rather than a wrong one. A day that `extents` draw from midnight to midnight counts by its middle, so there they meet at noon. Without a time axis the texts have to be the same, letter for letter.',
    },
    {
      id: "one-range",
      title: "One range",
      text: "A range is in the units of the axis. On an axis of names these are row numbers, so charts that share one need the same rows; charts with different rows meet by time or by number. Charts line up only when their data also begins and ends at the same place. A chart zooms in no further than three of its own rows, so far into the hours a chart by the day stays behind.",
    },
    {
      id: "beside-the-charts",
      title: "Lists, maps and legends beside the charts",
      text: "`useChartGroup()` in a component inside the group answers what the charts share, and lets it change that. Such a component renders with every row the cursor crosses, so keep it small. The charts themselves draw only their lines and tooltips again, and not their marks.",
      code: 'function Moment() {\n  const { index } = useChartGroup();\n  return <p>At {index ?? "no row"}</p>;\n}',
    },
    {
      id: "one-selection",
      title: "One picked row",
      text: "Which row is picked stays with your page, since you mostly do something with it. Give every chart the same `value` and `onValueChange`, and a pick in one shows in all.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the next chart. Each keeps a stop of its own." },
    {
      keys: "Arrow keys",
      action: "Move through the rows of the chart one is on, and the lines of the others follow.",
    },
    { keys: "Escape", action: "Hides the tooltip, and the lines in the others." },
  ],
  accessibility:
    "Each chart keeps its own slider, summary and table. Moving through one never moves the focus, and no other chart speaks. With label the charts are a named group.",
  motion: "The lines in the other charts follow at once, without a movement of their own.",
} as const satisfies Item;
