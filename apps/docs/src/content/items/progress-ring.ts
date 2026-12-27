import type { ProgressRingGoal, ProgressRingOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const progressRingProps = {
  rings: {
    type: "readonly ProgressRingGoal[]",
    description:
      "One to four goals, the outermost ring first. Of more, the first four are drawn and all are listed.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The ring is 3, 7 or 12rem wide. The smallest has no text in it. A width in className is that of ring and legend together.",
  },
  thickness: {
    type: '"thin" | "md" | "thick"',
    default: '"md"',
    description: "How wide the stroke is. Four thick rings are as wide as there is room for.",
  },
  legend: {
    type: '"end" | "bottom" | "none"',
    default: '"end"',
    description:
      "Names, values and shares beside the ring, below it, or not at all. end goes below where there isn't 10rem beside the ring.",
  },
  center: {
    type: '"share" | "value" | "none"',
    default: '"share"',
    description: "What stands in the middle of a single ring. Several leave no room for it.",
  },
  over: {
    type: '"overlap" | "stop"',
    default: '"overlap"',
    description: "What a ring does past its goal: it goes round again, or it stays closed.",
  },
  label: chartRows.label,
  description: chartRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers how many of several goals are reached.",
  },
  format: {
    ...chartRows.format,
    description: `${chartRows.format.description} A ring's own format wins.`,
  },
  locale: chartRows.locale,
  animate: {
    type: '"change" | "enter" | "none"',
    default: '"change"',
    description:
      "Rings glide to new values; with enter they also fill once, when they are first seen.",
  },
  valueText: {
    type: "string",
    default: '"{value} of {goal} {unit}"',
    description: "How a value and its goal are written, for another language or another order.",
  },
  reachedText: {
    type: "string",
    default: '"{reached} of {count} goals reached."',
    description: "The summary of several rings for screen readers.",
  },
  noGoalLabel: {
    type: "string",
    default: '"No goal"',
    description: "Stands in place of the share when a goal is zero or less.",
  },
  indexLabel: { ...chartRows.indexLabel, default: '"Name"' },
  valueLabel: { type: "string", default: '"Value"', description: "Header of the values." },
  goalLabel: { type: "string", default: '"Goal"', description: "Header of the goals." },
  shareLabel: { type: "string", default: '"Share"', description: "Header of the shares." },
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader says for the placeholder.",
  },
} satisfies PropDocs<ProgressRingOwnProps>;

const progressRingGoalProps = {
  id: { type: "string", description: "Tells the ring apart from the others." },
  label: { type: "string", description: "Its name in the legend and in the table." },
  value: {
    type: "number | null",
    description: "How much is done. 0 is a dot at the top, and null has no mark at all.",
  },
  goal: {
    type: "number",
    description: "How much closes the ring. Zero or less is no goal, with a dashed track.",
  },
  color: {
    type: "string",
    default: "var(--chart-<n>)",
    description:
      "Any CSS colour. Keep it at a contrast of 3:1 against the surface the ring sits on.",
  },
  unit: { type: "string", description: 'Written after the numbers, such as "steps".' },
  format: {
    type: "Intl.NumberFormatOptions",
    default: "the chart's format",
    description: "How this ring's numbers are written.",
  },
} satisfies PropDocs<ProgressRingGoal>;

export default {
  kind: "chart",
  id: "progress-ring",
  title: "Progress Ring",
  description: "One to four goals as rings that close, and go on past 100%.",
  category: "charts",
  keywords: ["activity rings", "goal", "target", "radial progress", "completion", "daily goal"],
  imports: ["ProgressRing"],
  usage:
    'export function Today() {\n  return (\n    <ProgressRing\n      label="Today"\n      rings={[\n        { id: "steps", label: "Steps", value: 9000, goal: 10000, unit: "steps" },\n        { id: "focus", label: "Focus", value: 3, goal: 4, unit: "hours" },\n      ]}\n    />\n  );\n}',
  examples: [
    "progress-ring-basic",
    "progress-ring-three",
    "progress-ring-table",
    "progress-ring-value",
  ],
  exampleTitles: {
    "progress-ring-three": "Three goals, one of them passed",
    "progress-ring-table": "In a table row",
    "progress-ring-value": "The value in the middle",
  },
  props: [
    { component: "ProgressRing", rows: progressRingProps, inherits: renderNote("figure") },
    { component: "ProgressRing rings", rows: progressRingGoalProps },
  ],
  variants: {
    axes: {
      rings: [1, 2, 3, 4],
      thickness: ["thin", "md", "thick"],
      size: ["sm", "md", "lg"],
      state: ["default", "over"],
    },
  },
  notes: [
    {
      id: "past-the-goal",
      title: "Past the goal",
      text: 'A ring that is past its goal goes round again, and its head lies on the first lap with an edge and a shadow. So 130% looks neither like 30% nor like 100%. From 300% on the drawing stays as it is, and the number tells the rest. A ring just short of its goal keeps a gap, and shares are cut, not rounded: 99.6% reads 99%. With `over="stop"` a ring stays closed at its goal.',
    },
    {
      id: "goal-or-task",
      title: "A goal, not a task",
      text: "A Progress Ring says how much of a goal is reached, which can go up and down and past the end. For a task that is running, such as an upload, use Progress: screen readers know it as something that ends.",
    },
    layoutNote(
      'A Progress Ring is 3, 7 or 12rem wide with `size`, and the legend stands beside it, or below it where there isn\'t 10rem for it. With `legend="none"` the chart is only as wide as its ring, for a table row or a line of text; a width in `className` then makes the ring larger or smaller.',
      "In a right-to-left page the legend follows the page, and the rings still run clockwise.",
    ),
    chartColoursNote,
  ],
  accessibility:
    'The legend is a table of each goal\'s value and share, so the rings are never the only way in. It names them from the outside in, so they can be told apart without colour too, and pointing at a name lets the other rings fade. Without a legend a single ring is a meter that says "9,000 of 10,000 steps, 90%", and several rings have a table for screen readers. Forced colours and print keep the rings.',
  motion:
    "A ring glides to a new value in 300 ms. With reduced motion and in a hidden tab it is there at once. Nothing moves when it appears, unless you ask for that with animate.",
  variables: [
    {
      name: "--glowyx-progress-ring-width",
      default: "7rem",
      description: "How wide the ring is.",
      part: ["progress-ring-box", "progress-ring"],
    },
  ],
} as const satisfies Item;
