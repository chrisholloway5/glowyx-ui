import type { TimelineChartEvent, TimelineChartOwnProps, TimelineChartState } from "glowyx-ui";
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

const {
  size: _size,
  format: _format,
  axisFormat: _axisFormat,
  guide: _guide,
  rowWidth: _rowWidth,
  defaultRange: _defaultRange,
  onRangeChange: _onRangeChange,
  ...baseRows
} = chartBaseRows;

const timelineChartProps = {
  data: { type: "readonly T[]", description: "One row for each span, in any order." },
  laneKey: { type: "LabelKey<T>", description: "The field that names the lane." },
  startKey: {
    type: "TimeKey<T>",
    description:
      'The field with the start: a date or a date and time as text, a Date, or milliseconds. A year such as "1784" will do.',
  },
  endKey: {
    type: "TimeKey<T>",
    description:
      "The field with the end. Null in it means still going. Without this prop every row is a moment.",
  },
  stateKey: { type: "LabelKey<T>", description: "The field with the state, which colours a span." },
  states: {
    type: "TimelineChartState[]",
    description:
      "The states in the order of the legend. One that isn't listed comes after them, under its own value.",
  },
  nameKey: {
    type: "LabelKey<T>",
    default: "the name of the state",
    description: "The field with a name for each span.",
  },
  now: {
    type: "TimeValue | false",
    default: "false",
    description:
      "The present, as you know it: a line there, and the end of what is still going. Without it such spans end where the data does.",
  },
  events: {
    type: "TimelineChartEvent[]",
    default: "[]",
    description: "Moments beside the data, as small diamonds on their lanes.",
  },
  laneOrder: {
    type: '"given" | "first" | "longest"',
    default: '"given"',
    description:
      "The lanes as they come in the data, by their first start, or the one with the most time first.",
  },
  overlap: {
    type: '"rows" | "merge"',
    default: '"rows"',
    description:
      "Spans at the same time take rows of their lane, or keep to one row, where those of one state become one span.",
  },
  labels: {
    type: '"auto" | "none"',
    default: '"auto"',
    description: "Writes the names into the spans where they fit.",
  },
  laneHeight: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "How high a row is: 1, 1.5 or 2.25rem.",
  },
  ...baseRows,
  range: {
    type: "[from: TimeValue, to: TimeValue] | null",
    default: "null",
    description:
      "The stretch of time that shows. A span that goes on beyond it has an arrow at that edge. null shows all.",
  },
  value: {
    type: "string | null",
    description:
      "The picked span, by its idKey, or else by its lane and its start with a space between (a Date as its ISO text). With it, with defaultValue or with onValueChange, a click, a tap or Enter picks a span.",
  },
  defaultValue: { type: "string | null", description: "The span that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the span that was picked, and with null when it is pressed again.",
  },
  idKey: {
    type: "LabelKey<T>",
    default: "the lane and the start",
    description: "The field that tells spans apart, for value.",
  },
  text: {
    type: "Partial<TimelineChartText>",
    description:
      "The words the chart writes itself, for another language: State, Start, End, Length, Still going, the summary and all that every chart says.",
  },
} satisfies PropDocs<TimelineChartOwnProps>;

export default {
  kind: "chart",
  id: "timeline-chart",
  title: "Timeline Chart",
  description: "Shows what each machine, person or place was doing when, as spans in lanes.",
  category: "charts",
  keywords: ["state timeline", "swimlane", "schedule", "shifts", "uptime", "machine states"],
  imports: ["TimelineChart"],
  usage:
    'export function Machines() {\n  const log = [\n    { machine: "Press 1", state: "Running", from: "2026-03-10T06:00", to: "2026-03-10T09:10" },\n    { machine: "Press 1", state: "Stopped", from: "2026-03-10T09:10", to: "2026-03-10T09:55" },\n    { machine: "Press 2", state: "Running", from: "2026-03-10T06:30", to: "2026-03-10T10:00" },\n  ];\n\n  return (\n    <TimelineChart\n      data={log}\n      laneKey="machine"\n      startKey="from"\n      endKey="to"\n      stateKey="state"\n      label="Machines this morning"\n    />\n  );\n}',
  examples: [
    "timeline-chart-basic",
    "timeline-chart-shifts",
    "timeline-chart-ongoing",
    "timeline-chart-moments",
    "timeline-chart-zoom",
    "timeline-chart-eras",
  ],
  props: [
    { component: "TimelineChart", rows: timelineChartProps, inherits: renderNote("figure") },
    {
      component: "TimelineChart states",
      rows: {
        value: { type: "string", description: "What the field of stateKey holds." },
        label: { type: "string", description: "Its name in the legend and in the tooltip." },
        tone: {
          type: '"default" | "info" | "success" | "warning" | "error"',
          description: "What it means, for its colour. Without it the chart colour of its place.",
        },
        color: { type: "string", description: "Any CSS colour, before tone." },
      } satisfies PropDocs<TimelineChartState>,
    },
    {
      component: "TimelineChart events",
      rows: {
        lane: {
          type: "string",
          description: "The name of its lane. A new name makes a lane of its own.",
        },
        at: { type: "TimeValue", description: "When it was." },
        label: { type: "string", description: "What it was." },
      } satisfies PropDocs<TimelineChartEvent>,
    },
  ],
  variants: {
    axes: {
      laneHeight: ["sm", "md", "lg"],
      labels: ["auto", "none"],
      overlap: ["rows", "merge"],
      state: ["default", "selected", "ongoing"],
    },
  },
  notes: [
    {
      id: "still-going",
      title: "Still going",
      text: "A span whose end is `null` goes on until `now`, and its end reads Still going. The chart never looks at the clock itself, or what a server renders would differ from what the browser does. Pass the time you loaded the data, and a new one whenever you like.",
    },
    {
      id: "short-spans",
      title: "Spans too short to see",
      text: "Every span is at least 2 pixels wide, so a restart of a second shows in a year. Several short ones of one state that lie close become one, which says how many they are and how long they took together, and so do close moments. Pass a shorter `range`, and they come apart.",
    },
    {
      id: "wrong-rows",
      title: "Rows that are wrong",
      text: "A row without a start, or one that ends before it starts, isn't drawn. The hidden table still has it and says what is wrong.",
    },
    {
      id: "which-timeline",
      title: "Which timeline",
      text: "This chart is for times you compare. For a story that is read from one step to the next, such as the history of an order, use Timeline.",
    },
    layoutNote(
      "A Timeline Chart is as wide as its place and as high as its lanes, whose rows are 1, 1.5 or 2.25rem with `laneHeight`. The names of the lanes stand beside them and take at most 40% of a narrow chart.",
      "The plot doesn't mirror in a right-to-left page: time runs from left to right in it, and the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the plot, at the last span, or at the one you left." },
    { keys: "Arrow Right or Arrow Left", action: "Moves to the next or the previous span." },
    {
      keys: "Arrow Down or Arrow Up",
      action: "Moves to the next lane or the one before, at the same time.",
    },
    ...chartKeyboard.slice(3, 5),
    { keys: "Enter or Space", action: "Picks the span, in a chart whose spans can be picked." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility: `${chartAccessibility} The slider reads each span with its lane, state, start, end and length. States differ by pattern as well as by colour, and long spans carry their names.`,
  motion: chartFrameMotion,
  size: {
    limit: 4_400,
    why: "It draws spans, moments, groups of them, names, cut ends and the present, and puts each into words. All it reckons is in Timeline Spans already.",
  },
  variables: [
    {
      name: "--glowyx-timeline-chart-radius",
      type: "radius",
      default: "calc(var(--radius) / 4)",
      description: "The corner of a span. The track behind it and the frame round it follow.",
      part: ["timeline-chart-track", "timeline-chart-span", "timeline-chart-selected"],
    },
    {
      name: "--glowyx-timeline-chart-now-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line of the present, with its dot and its light.",
      part: ["timeline-chart-now", "timeline-chart-now-dot"],
    },
  ],
} as const satisfies Item;
