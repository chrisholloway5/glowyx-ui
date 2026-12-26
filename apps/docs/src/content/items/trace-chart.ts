import type {
  TraceChartDetailsOwnProps,
  TraceChartGroup,
  TraceChartOwnProps,
  TraceChartToolbarOwnProps,
  TraceSpan,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const traceChartProps = {
  spans: {
    type: "readonly TraceSpan[]",
    description:
      "The steps, in any order. Of two with one id the later one counts, so a stream can send a step again when it ends.",
  },
  now: {
    type: "number",
    default: "the last time that a span names",
    description:
      "What time it is, on the scale of the spans: how far the bars of steps without an end reach. The chart has no clock of its own.",
  },
  expanded: {
    type: 'readonly string[] | number | "all"',
    description:
      "Which steps stand open, when you hold it: their ids, so many levels from the top, or all.",
  },
  defaultExpanded: {
    type: 'readonly string[] | number | "all"',
    default: '"all"',
    description: "What stands open to begin with. Steps that come later go by it too.",
  },
  onExpandedChange: {
    type: "(expanded: string[]) => void",
    description: "Called with the ids of all steps that then stand open.",
  },
  value: { type: "string | null", description: "The id of the chosen step, when you hold it." },
  defaultValue: { type: "string | null", description: "The step that is chosen to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the id of the chosen step, and with null when it is pressed again.",
  },
  critical: {
    type: "boolean",
    default: "false",
    description:
      "Draws a line under the steps that decided how long it all took: to make the trace shorter, shorten one of these.",
  },
  groups: {
    type: "readonly TraceChartGroup[]",
    description:
      "Names, colours and icons of the kinds of work. model, tool and agent have a name and an icon already. Any other is named by its value and gets a shape.",
  },
  unit: {
    type: '"auto" | "ms" | "s"',
    default: '"auto"',
    description:
      "auto writes milliseconds below a second, seconds below a minute, then minutes and hours.",
  },
  columns: {
    type: '("duration" | "tokens" | "cost" | "group")[]',
    default: '["duration"]',
    description:
      "duration stands at the end of each bar. The others are columns after the bars, which a narrow chart leaves to the details.",
  },
  currency: { type: "string", default: '"USD"', description: "The currency of cost." },
  foldGaps: {
    type: "boolean",
    default: "false",
    description:
      "Draws each pause that is longer than all the work together as a narrow stretch that says how long it was.",
  },
  search: {
    type: "string",
    description:
      "Shows the steps with one of these words in their name, group or note, and all that is above them. For when you hold it.",
  },
  defaultSearch: { type: "string", default: '""', description: "The search to begin with." },
  onSearchChange: { type: "(search) => void", description: "Called with each new search." },
  errorsOnly: {
    type: "boolean",
    description:
      "Shows the steps with the status error, and all that is above them. For when you hold it.",
  },
  defaultErrorsOnly: {
    type: "boolean",
    default: "false",
    description: "Whether only errors show to begin with.",
  },
  onErrorsOnlyChange: { type: "(errorsOnly) => void", description: "Called when that changes." },
  range: {
    type: "[from, to] | null",
    description:
      "What shows of the time, in milliseconds from the start of the trace, when you hold it. null is all of it.",
  },
  defaultRange: { type: "[from, to] | null", description: "What shows to begin with." },
  onRangeChange: {
    type: "(range) => void",
    description: "Called when a ChartZoom, or a trace that grows, moves it.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Rows of 24 or 32px." },
  maxHeight: {
    type: "string",
    default: '"36rem"',
    description: "How high the rows may get together before they scroll: a CSS length, or none.",
  },
  nameWidth: {
    type: "number",
    default: "240",
    description:
      "How wide the names are to begin with, in px, and at most 45% of the chart. People drag the line beside them.",
  },
  legend: {
    type: "boolean",
    default: "more than one group",
    description: "Names the groups below the chart.",
  },
  labels: {
    type: "Partial<TraceChartLabels>",
    description:
      "The words of the chart, its toolbar and its details, in another language. step returns the sentence a screen reader says for a row.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: chartBaseRows.summary,
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
  locale: chartBaseRows.locale,
  children: {
    type: "ReactNode",
    description: "A TraceChartToolbar, TraceChartDetails, a ChartZoom.",
  },
} satisfies PropDocs<TraceChartOwnProps>;

const spanProps = {
  id: { type: "string", description: "Tells the step apart from all others." },
  parentId: {
    type: "string | null",
    description: "The step that started it. Without one it stands at the top.",
  },
  name: { type: "string", description: "What it did." },
  start: {
    type: "number",
    description: "In milliseconds from any zero that all spans share, such as Date.now().",
  },
  end: {
    type: "number | null",
    description: "On the same scale. Without one the step still runs.",
  },
  group: { type: "string", description: "The kind of work, which gives it its colour." },
  status: {
    type: '"pending" | "running" | "waiting" | "done" | "error" | "stopped"',
    description: "Default done for a step with an end, and running for one without.",
  },
  tokens: { type: "number | null", description: "For the column tokens, and the details." },
  cost: {
    type: "number | string | null",
    description: "For the column cost, and the details. A decimal as text stays exact.",
  },
  attributes: {
    type: "Record<string, unknown>",
    description: "What else is known. The details list it.",
  },
  note: { type: "string", description: "A sentence for the details, such as an error's." },
} satisfies PropDocs<TraceSpan>;

const groupProps = {
  value: { type: "string", description: "What group of the spans says." },
  label: { type: "string", description: "Its name in the legend and in sentences." },
  color: {
    type: "string",
    default: "a chart colour",
    description: "A CSS colour, with a contrast of 3:1 to the page.",
  },
  icon: {
    type: "ReactNode",
    default: "a shape",
    description: "Stands before each name, so that nobody has to go by the colour.",
  },
} satisfies PropDocs<TraceChartGroup>;

export default {
  kind: "chart",
  id: "trace-chart",
  title: "Trace Chart",
  description: "Nested steps of a request or a run on one time axis, to find where the time went.",
  category: "charts",
  keywords: [
    "waterfall",
    "spans",
    "tracing",
    "distributed trace",
    "opentelemetry",
    "agent run",
    "timeline",
    "build steps",
  ],
  imports: ["TraceChart", "TraceChartToolbar", "TraceChartDetails"],
  usage:
    'export function OneRequest() {\n  const spans = [\n    { id: "1", name: "GET /orders", start: 0, end: 240 },\n    { id: "2", parentId: "1", name: "Check session", start: 10, end: 40 },\n    { id: "3", parentId: "1", name: "Read orders", start: 50, end: 220 },\n  ];\n\n  return (\n    <TraceChart spans={spans} label="One request">\n      <TraceChartToolbar />\n      <TraceChartDetails />\n    </TraceChart>\n  );\n}',
  examples: [
    "trace-chart-basic",
    "trace-chart-critical",
    "trace-chart-details",
    "trace-chart-agent-run",
    "trace-chart-build",
    "trace-chart-running",
  ],
  props: [
    { component: "TraceChart", rows: traceChartProps, inherits: renderNote("figure") },
    { component: "TraceSpan", rows: spanProps },
    { component: "TraceChartGroup", rows: groupProps },
    {
      component: "TraceChartToolbar",
      rows: {
        children: { type: "ReactNode", description: "Your own buttons, after the others." },
      } satisfies PropDocs<TraceChartToolbarOwnProps>,
      inherits: renderNote("div"),
    },
    {
      component: "TraceChartDetails",
      rows: {
        children: {
          type: "(node: TraceNode) => ReactNode",
          description:
            "What you add below, for the chosen step, such as a link to its logs. The span is node.span.",
        },
      } satisfies PropDocs<TraceChartDetailsOwnProps>,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any section attribute. More on render in",
      },
    },
  ],
  variants: {
    axes: {
      state: ["expanded", "collapsed", "selected", "error", "running", "empty"],
      size: ["sm", "md"],
      critical: ["without", "with"],
      columns: ["none", "duration", "duration, tokens and cost"],
    },
    except: [
      {
        when: { state: ["empty"], size: ["sm"] },
        why: "Without steps there are no rows, whose height is all that size changes.",
      },
      {
        when: { state: ["empty"], critical: ["with"] },
        why: "Without steps there is no chain to mark.",
      },
      {
        when: { state: ["empty"], columns: ["none", "duration, tokens and cost"] },
        why: "Without steps there are no columns.",
      },
    ],
  },
  notes: [
    {
      id: "reading",
      title: "Reading a bar",
      text: "A bar has its full colour where the step worked itself, and is pale while it waited for the steps below it. A long pale bar is seldom the reason that something is slow: look for what is dark. The details say the same as a number, By itself.",
    },
    {
      id: "open-telemetry",
      title: "Spans from OpenTelemetry",
      text: "Its times are nanoseconds, too large for a number. Take the start of the trace away first, while they are still a BigInt, and divide what is left.",
      code: `const zero = spans.map((span) => BigInt(span.startTimeUnixNano)).reduce((a, b) => (a < b ? a : b));
const since = (time: string) => Number(BigInt(time) - zero) / 1e6;

const steps = spans.map((span) => ({
  id: span.spanId,
  parentId: span.parentSpanId,
  name: span.name,
  start: since(span.startTimeUnixNano),
  end: since(span.endTimeUnixNano),
  status: span.status?.code === 2 ? ("error" as const) : undefined,
}));`,
    },
    {
      id: "clocks",
      title: "Clocks that differ, and steps that are missing",
      text: "Between two machines a step can seem to start before the one that called it. It is then moved to the start of its parent, with all below it, and marked with a clock: the mark and the details say how much earlier it was reported. A step whose parent isn't there stands at the top with the words Missing parent, and moves below it when that one comes. What is chosen stays so.",
    },
    {
      id: "running",
      title: "A trace that still runs",
      text: "Leave `end` out and pass `now`, from a timer or with each message of the stream: the bars grow to it, and fade at their end. With `foldGaps` a run that waited for a person over night still shows its work on both sides.",
    },
    {
      id: "zoom",
      title: "Zoom, and long traces",
      text: "A ChartZoom inside the chart zooms along time with the wheel, two fingers, its buttons, and with plus, minus and 0 on a row. Above 200 rows only those near the view are in the page, so the browser's own search doesn't find the others: give a long trace a TraceChartToolbar.",
    },
    layoutNote(
      "The chart is as high as its rows, up to `maxHeight`, and then scrolls below its axis. Below 28rem each row has two lines, the name and its bar, and the columns go. The details stand beside the rows from 48rem, else below them.",
      "In a right-to-left page the names stand at the right, while time still runs from left to right.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the line beside the names, then to the step you left, and out of the rows.",
    },
    { keys: "Arrow Down or Arrow Up", action: "Moves to the next or previous row." },
    {
      keys: "Arrow Right",
      action:
        "Opens a closed step, or moves from an open one to the first below it. In a right-to-left page it is Arrow Left.",
    },
    {
      keys: "Arrow Left",
      action:
        "Closes an open step, or moves to the one above. In a right-to-left page it is Arrow Right.",
    },
    { keys: "Page Up or Page Down", action: "Moves ten rows." },
    { keys: "Home or End", action: "Moves to the first or the last row." },
    { keys: "Enter or Space", action: "Chooses the step, or lets go of it." },
    { keys: "+, - and 0", action: "With a ChartZoom: zooms in, out, and shows all." },
    {
      keys: "Shift + Arrow Left or Arrow Right",
      action: "With a ChartZoom: moves along time.",
    },
  ],
  accessibility:
    "The rows are a treegrid, one stop in the Tab order. Each is read as a sentence with its name, group, length, start and status, and with what the marks mean: on the critical path, moved, missing its parent, how many steps failed inside. Colour never stands alone: groups have an icon or a shape, and a failed step an icon and a line. The figure is described by a sentence with the length and the slowest step.",
  motion:
    "Only the arrow of a step turns, in 150 ms, and the icon of one that runs. With reduced motion both keep still.",
  size: {
    limit: 9_600,
    why: "Three parts: a tree of rows with its keys, a time axis with folds and a zoom, a toolbar and the details of a step.",
  },
  variables: [
    {
      name: "--glowyx-trace-chart-bar-height",
      default: "0.875rem",
      description: "How high a bar is, in a chart that is wide enough for its columns.",
      part: "trace-chart-bar",
    },
    {
      name: "--glowyx-trace-chart-radius",
      type: "radius",
      default: "3px",
      description: "The corner of a bar.",
      part: "trace-chart-bar",
    },
    {
      name: "--glowyx-trace-chart-details-width",
      default: "17rem",
      description: "How wide the details beside a wide chart are.",
      part: "trace-chart-details",
    },
  ],
} as const satisfies Item;
