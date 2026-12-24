import type { LiveChartOwnProps, LiveChartToggleProps, LiveRowsOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartAccessibility, chartBaseRows, chartKeyboard } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { everyPropOf, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const {
  animate: _animate,
  annotations: _annotations,
  defaultRange: _defaultRange,
  defaultValue: _defaultValue,
  emptyLabel: _emptyLabel,
  grid: _grid,
  guide: _guide,
  idKey: _idKey,
  indexAxis: _indexAxis,
  legendPlacement: _legendPlacement,
  onRangeChange: _onRangeChange,
  onValueChange: _onValueChange,
  range: _range,
  rowWidth: _rowWidth,
  text: _text,
  timeZone: _timeZone,
  value: _value,
  ...baseRows
} = chartBaseRows;

const liveChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "The measurements. Those that arrive late are put in their place. useLiveRows gathers them from a feed.",
  },
  index: {
    type: "TimeKey<T>",
    description:
      "The field with the time: milliseconds, a Date or ISO text. No two rows have the same.",
  },
  series: {
    type: "LiveChartSeries[]",
    description:
      "One line each: { key, label, color, format }. A line goes on past a row that has no value for it.",
  },
  window: {
    type: "number",
    default: "60000",
    description: "How much time the plot shows, in milliseconds.",
  },
  paused: { type: "boolean", description: "Whether the window is held, when you hold that." },
  defaultPaused: {
    type: "boolean",
    default: "false",
    description: "Whether it is held to begin with.",
  },
  onPausedChange: {
    type: "(paused) => void",
    description: "Called when the reader presses Pause or Play.",
  },
  showToggle: {
    type: "boolean",
    default: "true",
    description:
      "The Pause button above the plot. What moves by itself needs one, so leave it out only where a LiveChartToggle elsewhere on the page holds this chart.",
  },
  smooth: {
    type: "boolean",
    default: "true",
    description: "Curves in place of straight lines.",
  },
  area: { type: "boolean", default: "false", description: "Fills the space under the lines." },
  lag: {
    type: "number",
    default: "about two rows, no less than 1000",
    description:
      "How far the window stays behind the newest row, in milliseconds: long enough for the next one to be there. Rows that come unevenly need more.",
  },
  staleAfter: {
    type: "number",
    default: "10000, or three rows of a slower feed",
    description:
      "After this many milliseconds without a new row the window stops, the lines go grey and staleLabel shows. 0 is at once, for a feed that is known to be down.",
  },
  staleLabel: {
    type: "string",
    default: '"No new data"',
    description: "What stands above the plot then, before how long ago the last row came.",
  },
  maxGap: {
    type: "number",
    default: "three usual distances",
    description:
      "The longest time between two values that a line still bridges, in milliseconds. A longer one is a gap.",
  },
  maxRows: {
    type: "number",
    default: "2000",
    description: "The most rows it draws. The oldest go first.",
  },
  baseline: {
    type: '"zero" | "data"',
    default: '"zero"',
    description: "Whether the value axis always has zero, or fits the data.",
  },
  min: {
    type: "number",
    description: "The lower end of the value axis. With max as well, the axis never changes.",
  },
  max: { type: "number", description: "The upper end of the value axis." },
  legendPlacement: {
    type: '"top" | "bottom" | "end"',
    default: '"bottom"',
    description: "Where the names stand. The Pause button has the place above the plot.",
  },
  annotations: {
    type: "LiveChartAnnotation[]",
    description:
      'Limits and shaded stretches of the value axis, as plain data: { type: "line", axis: "value", at: 80, label: "Limit" }.',
  },
  timeZone: {
    type: "string",
    default: '"UTC"',
    description:
      'Whose clock the tooltip shows, and the axis while the chart is held, such as "Europe/Paris".',
  },
  animate: {
    type: '"change" | "none"',
    default: '"change"',
    description:
      "With none nothing glides or pulses, and the window moves a step for each new row, as it does with reduced motion.",
  },
  emptyLabel: {
    type: "string",
    default: '"Waiting for data"',
    description: "Stands in the chart's place until the first row.",
  },
  text: {
    type: "Partial<LiveChartText>",
    description:
      "The words the chart writes itself, for another language: Live, Paused, the count of new rows, the button and the hidden table.",
  },
  ...baseRows,
} satisfies PropDocs<LiveChartOwnProps>;

const toggleProps = {
  paused: { type: "boolean", description: "Whether the charts are held." },
  onPausedChange: { type: "(paused) => void", description: "Called with what is wanted now." },
  pauseLabel: { type: "string", default: '"Pause"', description: "The button while they move." },
  playLabel: { type: "string", default: '"Play"', description: "The button while they are held." },
} satisfies PropDocs<Omit<LiveChartToggleProps, keyof import("glowyx-ui").ButtonProps>>;

const rowsOptions = {
  maxRows: {
    type: "number",
    default: "2000",
    description: "The most rows it keeps. The oldest go first.",
  },
  every: {
    type: "number",
    default: "250",
    description:
      "At most one render in this many milliseconds, however many rows come. The first of a burst shows at once.",
  },
  initialRows: {
    type: "readonly T[]",
    default: "[]",
    description: "The rows to begin with, such as the last minute from your server.",
  },
} satisfies PropDocs<LiveRowsOptions<object>>;

const feed =
  "The example adds measurements for as long as it is on the page. With reduced motion the chart moves one step for each of them and nothing glides, and Pause stops that too.";

export default {
  kind: "chart",
  id: "live-chart",
  title: "Live Chart",
  description: "A line that moves on by itself as new measurements arrive, and can be held.",
  category: "charts",
  keywords: ["realtime", "real-time", "streaming", "monitoring", "websocket", "telemetry"],
  imports: ["LiveChart", "useLiveRows"],
  usageImports: [{ from: "react", names: ["useEffect"] }],
  clientUsage: true,
  usage:
    'export function Load({ url }: { url: string }) {\n  const { rows, push } = useLiveRows<{ time: number; load: number }>();\n\n  useEffect(() => {\n    const socket = new WebSocket(url);\n    socket.onmessage = (event) => push(JSON.parse(event.data));\n    return () => socket.close();\n  }, [url, push]);\n\n  return (\n    <LiveChart\n      data={rows}\n      index="time"\n      series={[{ key: "load", label: "Load" }]}\n      label="Server load"\n    />\n  );\n}',
  examples: [
    "live-chart-basic",
    "live-chart-burst",
    "live-chart-limit",
    "live-chart-pause",
    "live-chart-group",
  ],
  props: [
    { component: "LiveChart", rows: liveChartProps, inherits: renderNote("figure") },
    {
      component: "LiveChartToggle",
      rows: toggleProps,
      inherits: everyPropOf("button", "Base UI Button"),
    },
    { component: "useLiveRows", rows: rowsOptions },
  ],
  variants: {
    axes: {
      fill: ["line", "area"],
      state: ["live", "paused", "stale", "empty"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { fill: ["area"], state: ["empty"] },
        why: "Without rows there is no line, and nothing under it to fill.",
      },
    ],
  },
  size: {
    limit: 6000,
    why: "Three pieces that are only of use together: the chart with a plot, a clock and an axis of its own, its button, and the hook that gathers the rows.",
  },
  exceptions: [{ check: "reduced-motion", why: feed }],
  notes: [
    {
      id: "feeding-it",
      title: "Feeding it",
      text: "`useLiveRows` returns `rows`, `push` and `clear`. `push` takes one row or a list, stays the same function, and gathers what comes in quick succession: a socket with 500 messages a second renders the chart four times. Rows need the time they were measured at, not the one they arrived at. The chart finds out by itself how far the clock that wrote them is from the reader's.",
    },
    {
      id: "behind-the-present",
      title: "A little behind",
      text: "The window ends about two rows before the newest one. A smooth curve only knows where to go when the next point is there, so what you see is final: no line jumps or wriggles when a row arrives. With `smooth={false}` one row is enough. `lag` sets it yourself.",
    },
    {
      id: "gaps",
      title: "Gaps and silence",
      text: "Where two values are more than three usual distances apart the line has a gap, since nobody knows what was in between. When nothing comes at all, the window moves on until `staleAfter`, then stops and says how long ago the last row came. The next one starts it again.",
    },
    {
      id: "value-axis",
      title: "A calm value axis",
      text: "The axis makes room before a high value comes in, and takes it back only ten seconds after the value has left. For percentages give it both `min` and `max`, and it never changes.",
    },
    {
      id: "several-charts",
      title: "Several charts at once",
      text: "Give all of them the same `paused` and one LiveChartToggle, and leave their own buttons out with `showToggle={false}`. Charts of the same rows move as one.",
    },
    layoutNote(
      "A Live Chart is 16rem tall, or 10 and 24rem with `size`. Pass `className` to change that, such as `h-80`.",
      "Time runs from left to right on every page, so the plot, its axes and the arrow keys don't mirror, while the button, the legend and the tooltip follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} While the chart moves that table has the latest, lowest and highest value of each series, and every row once it is held. The Pause button is the first control. New values are never announced; that the feed went silent or came back is.`,
  motion:
    "The window glides at one pace, and the newest point has a soft pulse. Both rest while the chart is held, out of view or in a hidden tab. With reduced motion nothing glides or pulses: the window moves one step for each new row.",
} as const satisfies Item;
