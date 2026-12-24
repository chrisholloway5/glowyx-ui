import type {
  ChartGridProps,
  ChartGuideProps,
  ChartIndexAxisProps,
  ChartValueAxisProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const indexAxisProps = {
  labels: {
    type: '"auto" | "ends" | "all" | "none"',
    default: '"auto"',
    description:
      "Which names show: as many as fit on a line with the latest among them, the first and the last, as many as fit in two lines, or none.",
  },
  title: { type: "string", description: "What the axis counts, written below it." },
  angle: { type: "0 | 45", default: "0", description: "Turns long names by 45 degrees." },
  group: {
    type: "string",
    description:
      "A text field that joins neighbouring rows under one larger name, such as the quarter of a month.",
  },
  icons: {
    type: "Record<string, ReactNode>",
    description: "A 16px picture for the row of that name, such as a flag.",
  },
} satisfies PropDocs<ChartIndexAxisProps>;

const valueAxisProps = {
  side: {
    type: '"start" | "end"',
    default: '"start"',
    description: "The left side of the plot or the right one, in every language.",
  },
  placement: {
    type: '"outside" | "inside"',
    default: '"outside"',
    description:
      "Beside the plot, or in it above the gridlines, which leaves a phone the whole width.",
  },
  title: { type: "string", description: "What the values are, written level above the axis." },
  ticks: {
    type: "number",
    default: "3, 4 or 6, by the chart's size",
    description: "About how many stretches the ticks make.",
  },
  hidden: { type: "boolean", default: "false", description: "Leaves the numbers out." },
  reverse: {
    type: "boolean",
    default: "false",
    description:
      "Small values on top, for places in a ranking or depths. Not for bars or areas, which stand on zero.",
  },
} satisfies PropDocs<ChartValueAxisProps>;

const gridProps = {
  lines: {
    type: '"value" | "index" | "both" | "none"',
    default: '"value"',
    description: "Lines at the values, at the names, both or none.",
  },
  dashed: { type: "boolean", default: "false", description: "Draws them dashed." },
} satisfies PropDocs<ChartGridProps>;

const guideProps = {
  show: {
    type: '"index" | "value" | "both" | "none"',
    default: '"index"',
    description:
      "The lines from the row one is on: at the row, at its value, both or none. With value and both the axes say where they meet them.",
  },
} satisfies PropDocs<ChartGuideProps>;

export default {
  kind: "chart",
  id: "chart-axis",
  title: "Chart Axis",
  description:
    "The axes, gridlines and cursor lines of every chart, with labels that never collide.",
  category: "charts",
  keywords: ["ticks", "grid lines", "axis labels", "x axis", "y axis", "crosshair"],
  imports: ["AreaChart"],
  usage:
    'export function Rain() {\n  const months = [\n    { month: "Jan", rain: 78 },\n    { month: "Feb", rain: 61 },\n    { month: "Mar", rain: 55 },\n  ];\n\n  return (\n    <AreaChart\n      data={months}\n      index="month"\n      series={[{ key: "rain", label: "Rain" }]}\n      indexAxis={{ title: "Month" }}\n      valueAxis={{ title: "Millimetres", placement: "inside" }}\n      grid={{ dashed: true }}\n      guide="both"\n      label="Rain by month"\n    />\n  );\n}',
  examples: ["chart-axis-basic", "chart-axis-inside", "chart-axis-long-names"],
  props: [
    { component: "indexAxis", rows: indexAxisProps },
    { component: "valueAxis", rows: valueAxisProps },
    { component: "grid", rows: gridProps },
    { component: "guide", rows: guideProps },
  ],
  variants: {
    axes: {
      placement: ["outside", "inside"],
      side: ["start", "end"],
      labels: ["auto", "ends", "all", "none"],
      lines: ["value", "index", "both", "none"],
    },
  },
  notes: [
    {
      id: "in-a-chart",
      title: "In a chart",
      text: "Every chart with axes draws these parts itself and takes their props as `indexAxis`, `valueAxis`, `grid` and `guide`. The parts are `ChartIndexAxis`, `ChartValueAxis`, `ChartGrid` and `ChartGuide`, for a plot that you build without ChartPlot. They stand inside a ChartFrame.",
    },
  ],
  accessibility:
    "The axes are hidden from screen readers: the chart's slider and table name every row and every value. Numbers keep their order in a right-to-left page, and the plot doesn't mirror.",
  size: {
    limit: 4_000,
    why: "It holds four parts, and every chart with axes loads them once: two axes, the lines and the guide.",
  },
} as const satisfies Item;
