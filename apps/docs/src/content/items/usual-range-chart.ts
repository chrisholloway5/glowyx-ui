import type { UsualRangeChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<UsualRangeChartOwnProps> = {
  data: {
    type: "readonly { date: string; value: number | null }[]",
    description: 'One row for each day, such as { date: "2026-05-03", value: 41 }.',
  },
  year: {
    type: "number",
    default: "the latest",
    description: "The year that is compared: the one that it begins in.",
  },
  history: {
    type: "readonly number[]",
    default: "all before",
    description: "The years that make the usual range.",
  },
  band: {
    type: "readonly [number, number]",
    default: "[0.1, 0.9]",
    description: "The shares of the years below the lower and the upper edge of the usual range.",
  },
  smooth: {
    type: "number",
    default: "7",
    description:
      "How many days an average takes, the day and those before it, for every year. 1 is none.",
  },
  yearStart: {
    type: "string",
    default: '"01-01"',
    description: "The month and day a year begins.",
  },
  show: {
    type: 'readonly ("band" | "middle" | "extremes")[]',
    default: "all three",
    description: "What is drawn besides this year's line.",
  },
  valueLabel: { type: "string", default: '"Value"', description: "What the values are." },
  now: {
    type: "Date | number | string",
    description: "Today on the clock of timeZone: days after it are left out.",
  },
  labels: {
    type: "Partial<UsualRangeChartLabels>",
    description: "The words, among them the sentences of the summary.",
  },
  ...chartBaseRows,
};

export default {
  kind: "chart",
  id: "usual-range-chart",
  title: "Usual Range Chart",
  description:
    "This year's line over the band of all years before, to see what is out of the ordinary.",
  category: "charts",
  keywords: [
    "seasonal comparison",
    "year over year band",
    "normal range",
    "anomaly against history",
  ],
  imports: ["UsualRangeChart"],
  usage:
    'export function Visitors() {\n  const days = Array.from({ length: 2400 }, (_, i) => ({\n    date: new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10),\n    value: 200 + ((i * 37) % 90),\n  }));\n\n  return <UsualRangeChart data={days} valueLabel="Visitors" label="Visitors this year" />;\n}',
  examples: ["usual-range-chart-basic", "usual-range-chart-outside", "usual-range-chart-months"],
  props: [{ component: "UsualRangeChart", rows: ownProps, inherits: renderNote("figure") }],
  variants: { axes: { show: ["all", "band", "line"], size: ["sm", "md", "lg"] } },
  notes: [
    {
      id: "usual",
      title: "What is usual",
      text: "For each day, the values of that day in the years before: the usual range runs from the 10th to the 90th of every 100 of them, the middle is the median, and the thin lines are the lowest and highest. With fewer than five earlier years on a day it has no range, and the chart says so. 29 February counts with the 28th. The chart foretells nothing.",
    },
    {
      id: "average",
      title: "Averages",
      text: "`smooth` averages each day with those before it, in this year and in the others alike, so that a weekday doesn't look like news, and a jump shows from its day on and never before it. A small one takes a few days to leave the usual range. What the chart says are these averages, and the sentence under it names them. A day without a value stays a gap in the line.",
    },
    layoutNote(
      "It is 10, 16 or 24rem high, and higher where its sentence needs the room, so that the plot keeps its own. A height in `className` wins.",
      "The plot runs from left to right on every page.",
    ),
    chartColoursNote,
  ],
  accessibility:
    "The summary says whether this year is out of the ordinary and since when. Each day is read with its value, the usual range and in how many years it was lower or higher, and a table has all of it.",
} as const satisfies Item;
