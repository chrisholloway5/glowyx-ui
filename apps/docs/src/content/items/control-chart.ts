import type { ControlChartOwnProps, ControlChartPhase } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  chartAccessibility,
  chartBaseRows,
  chartDataRows,
  chartFrameMotion,
  chartKeyboard,
} from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

// The chart has one series and names its own lines.
const {
  legend,
  legendPlacement,
  hiddenSeries,
  defaultHiddenSeries,
  onHiddenSeriesChange,
  ...baseRows
} = chartBaseRows;

const controlChartProps = {
  data: {
    type: "readonly T[]",
    description: "One row for each value, in the order in which they were measured.",
  },
  index: chartDataRows.index,
  valueKey: { type: "NumericKey<T>", description: "The field with the values." },
  limits: {
    type: '"auto" | { center, low, high }',
    default: '"auto"',
    description:
      "Worked out from the values, or limits that you know, which are taken as they are.",
  },
  baselineRows: {
    type: "number",
    default: "all rows",
    description:
      "Works the limits out from the first so many rows, at least ten, of each phase where there are some, so that a process that drifts can't shift its own yardstick.",
  },
  kind: {
    type: '"individual" | "mean" | "share"',
    default: '"individual"',
    description:
      "What a value is: one measurement, the mean of several, or a share from 0 to 1, written in percent.",
  },
  countKey: {
    type: "NumericKey<T>",
    description:
      "The field that says how many things each row stands for, for means and shares. Each row then has limits of its own: the more it stands for, the closer they are.",
  },
  zones: {
    type: "boolean",
    default: "false",
    description: "Shades one and two thirds of the way from the centre to the limits.",
  },
  signals: {
    type: '("outside" | "run" | "trend")[]',
    default: '["outside", "run"]',
    description:
      "What is marked: a value beyond a limit, eight or more in a row on one side of the centre, six or more in a row that rise or fall. The more you look for, the more false alarms there are.",
  },
  phases: {
    type: "ControlChartPhase[]",
    description:
      "Where the process was changed on purpose. Limits and signals begin anew from there.",
  },
  indexScale: chartDataRows.indexScale,
  valueLabel: { type: "string", default: '"Value"', description: "What the values are." },
  limitLabels: {
    type: 'Partial<Record<"high" | "center" | "low", string>>',
    default: "Upper limit, Centre, Lower limit",
    description: "The names of the three lines, in the tooltip and the table.",
  },
  signalLabel: {
    type: "string",
    default: '"Signal"',
    description: "The last column of the hidden table.",
  },
  signalText: {
    type: "(finding: ControlChartFinding, limit: string) => string",
    description:
      'What the tooltip, the slider and the list of signals say of a value. finding is "above", "below", "run" or "trend", and limit the one that a value is beyond.',
  },
  fewText: {
    type: "(count: number, phase: string | undefined) => string",
    description:
      "Stands below the plot while there are fewer than ten values to work limits out from.",
  },
  stateText: {
    type: "(facts: ControlChartFacts) => string",
    description:
      "The summary in words. By default how many values there are, the latest limits, and how many values have a signal.",
  },
  ...baseRows,
} satisfies PropDocs<ControlChartOwnProps>;

const phaseRows = {
  from: { type: "string", description: "The first row, by its text in the index field." },
  label: { type: "string", description: "Its name, at the top of the plot." },
} satisfies PropDocs<ControlChartPhase>;

export default {
  kind: "chart",
  id: "control-chart",
  title: "Control Chart",
  description: "Watches a process against its usual limits and marks what is out of the ordinary.",
  category: "charts",
  keywords: [
    "statistical process control",
    "spc",
    "shewhart",
    "control limits",
    "p-chart",
    "xmr",
    "quality",
    "outlier",
  ],
  imports: ["ControlChart"],
  usage:
    'export function FillWeights({ jars }: { jars: { jar: string; weight: number }[] }) {\n  return (\n    <ControlChart\n      data={jars}\n      index="jar"\n      valueKey="weight"\n      valueLabel="Weight"\n      format={{ style: "unit", unit: "gram" }}\n      label="Fill weight of each jar"\n    />\n  );\n}',
  examples: [
    "control-chart-basic",
    "control-chart-phases",
    "control-chart-share",
    "control-chart-given",
  ],
  props: [
    { component: "ControlChart", rows: controlChartProps, inherits: renderNote("figure") },
    { component: "ControlChart phases", rows: phaseRows },
  ],
  variants: {
    axes: {
      kind: ["individual", "mean", "share"],
      zones: ["without", "with"],
      state: ["in control", "with signals", "too few rows"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { state: ["too few rows"], zones: ["with"] },
        why: "Without limits there are no zones between them.",
      },
      {
        when: { state: ["too few rows"], kind: ["mean"] },
        why: "Without limits a mean looks like any other value.",
      },
    ],
  },
  notes: [
    {
      id: "limits",
      title: "Where the limits come from",
      text: "From the differences between neighbouring values, 2.66 times their mean, on each side of the centre. The standard deviation of all values is the usual mistake: the outliers one looks for make it larger, and then hide behind it. For shares with a `countKey` the limits come from the share itself and never leave 0 to 100%. They describe what the process does, not what it should do: a limit that a customer or a law sets belongs in `annotations`, or in `limits` when it is the yardstick.",
    },
    {
      id: "few-values",
      title: "Fewer than ten values",
      text: "Limits from a handful of values change with each new one, so the chart draws none and says below the plot how many there are. With `limits` of your own they show from the first value. A phase with fewer than ten values has none either, while the others keep theirs.",
    },
    {
      id: "signals",
      title: "The signals in your own code",
      text: "`controlLimits` and `controlSignals` are the functions behind the chart. They need no browser, so a server can send the alarm that the chart shows. Both count a missing value out: the row goes on after it.",
      code: `import { controlLimits, controlSignals } from "glowyx-ui";

const limits = controlLimits(weights, { baselineRows: 20 });
const signals = controlSignals(weights, limits, ["outside", "run"]);
const alarms = signals.flatMap((found, row) => (found.length > 0 ? [row] : []));`,
    },
    layoutNote(
      "A Control Chart is 16rem tall, or 10 and 24rem with `size`. Pass `className` to change that, such as `h-80`.",
      "The plot doesn't mirror in a right-to-left page, so the line, the axes and the arrow keys follow the screen, while the tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} The slider adds what is out of the ordinary to a value, such as "Above the upper limit of 504 g", a list after the plot names every such value, and the last column of the table has them too. The marks differ by shape and size besides colour: a ringed diamond for a value beyond a limit, a square for a run and a triangle for a trend.`,
  motion: chartFrameMotion,
  size: {
    limit: 3_500,
    why: "Limits by phase, zones, signals with their shapes and the words for each of them belong to one chart, or a value is marked without a reason.",
  },
} as const satisfies Item;
