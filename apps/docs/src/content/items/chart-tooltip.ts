import type { ChartTooltipOptions, ChartTooltipProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs, PropRow } from "../types.ts";

const placement = {
  type: '"beside" | "top" | "mark"',
  default: '"beside"',
  description:
    "Beside the row; along the plot's upper edge, for marks that fill the plot; or above the one mark that is meant, which is the default of a horizontal chart. In a plot under 20rem it takes three quarters of the width at most.",
} satisfies PropRow;
const max = {
  type: "number",
  default: "8",
  description:
    "Most rows. Of more, the largest stay, or the smallest on an axis with small values on top, and a last line counts the others. A plot under 20rem has four at most.",
} satisfies PropRow;
const sort = {
  type: '"series" | "value" | "stack"',
  default: '"series"',
  description: "The series' order, the largest value first, or from the top layer of a stack down.",
} satisfies PropRow;
const compare = {
  type: "string",
  description:
    "The key of the series that the others are set against, in percent. A change from 0 has no percentage.",
} satisfies PropRow;
const pinnable = {
  type: "boolean",
  default: "false",
  description:
    "Lets a click, a tap or Enter hold the tooltip. Its text can then be selected, and its links work.",
} satisfies PropRow;

const optionRows = {
  placement,
  sort,
  total: {
    type: "boolean",
    default: "false",
    description: "Adds the sum of a row, here and to what the slider says.",
  },
  compare,
  max,
  pinnable,
  content: {
    type: "ReactNode",
    description:
      "Your own content, below the title in place of the rows. A component in it reads them by useChartTooltip.",
  },
} satisfies PropDocs<ChartTooltipOptions>;

const tooltipRows = {
  x: {
    type: "number",
    description:
      "Outside of a ChartFrame: the place it belongs to, in percent of the nearest box around it that is relative and @container.",
  },
  y: { type: "number", default: "50", description: "The same from the top." },
  clear: { type: "number", default: "12", description: "Pixels to keep from that place." },
  title: { type: "ReactNode", description: "The heading." },
  rows: {
    type: "ChartTooltipItem[]",
    description: "The lines: { label, value, color?, swatch?, note? }.",
  },
  note: { type: "ReactNode", description: "A line in grey below the rows." },
  moreLabel: {
    type: "string",
    default: '"{count} more"',
    description: "The last line of a long list.",
  },
  children: { type: "ReactNode", description: "Your own content, in place of the rows." },
  placement,
  sort,
  compare,
  max,
  pinnable,
} satisfies PropDocs<ChartTooltipProps>;

export default {
  kind: "chart",
  id: "chart-tooltip",
  title: "Chart Tooltip",
  description:
    "The values under the pointer or the keyboard cursor, in a card that never gets cut off.",
  category: "charts",
  keywords: ["hover card", "chart hover", "data tooltip", "values on hover"],
  imports: ["AreaChart"],
  usage:
    'export function Accounts() {\n  const months = [\n    { month: "Jan", free: 820, team: 410 },\n    { month: "Feb", free: 860, team: 470 },\n    { month: "Mar", free: 910, team: 520 },\n  ];\n\n  return (\n    <AreaChart\n      data={months}\n      index="month"\n      series={[\n        { key: "team", label: "Team" },\n        { key: "free", label: "Free" },\n      ]}\n      tooltip={{ sort: "value", total: true }}\n      label="Accounts by plan"\n    />\n  );\n}',
  examples: [
    "chart-tooltip-standing",
    "chart-tooltip-basic",
    "chart-tooltip-compare",
    "chart-tooltip-pinned",
  ],
  props: [
    { component: "tooltip", rows: optionRows },
    { component: "ChartTooltip", rows: tooltipRows },
  ],
  variants: {
    axes: {
      placement: ["beside", "top", "mark"],
      content: ["values", "with total", "compared"],
    },
  },
  notes: [
    {
      id: "in-a-chart",
      title: "In a chart",
      text: "A chart on a Chart Frame, such as Area Chart, draws its own. Its `tooltip` prop takes the options in the table of that name, and `tooltip={false}` leaves it out. `ChartTooltip` by itself is for marks that you draw without a Chart Frame: `x` and `y` say where it stands.",
    },
    {
      id: "small-charts",
      title: "Small round charts",
      text: "Over a ring or a gauge of 12rem a card covers half of the marks. Name the mark in the hole in the middle instead, or below the chart, and keep the tooltip for charts with a plot around their marks.",
    },
    {
      id: "own-content",
      title: "Your own content",
      text: "Pass an element as `content`, whose component calls `useChartTooltip`. It answers `{ title, rows }` for the row that shows, with `key`, `label`, `color`, `value` and `text` in each row. The slider still says the values.",
      code: "function Best() {\n  const tooltip = useChartTooltip();\n  const best = tooltip?.rows.toSorted((a, b) => (b.value ?? 0) - (a.value ?? 0))[0];\n  return best ? <p>Most: {best.label}</p> : null;\n}\n\n<AreaChart tooltip={{ content: <Best /> }} … />",
    },
  ],
  keyboard: [
    { keys: "Escape", action: "Hides it, and lets go of one that is held." },
    { keys: "Enter or Space", action: "Holds it, with pinnable." },
  ],
  accessibility:
    "While it follows the cursor it is hidden from screen readers, because the chart's slider says the same words. Held, it is a group named by its title, and its links are in the Tab order after the slider. It shows nothing that the chart's table doesn't have.",
  size: {
    limit: 3_300,
    why: "It is one card for every chart: it finds its side by CSS alone, sorts, compares, pins and shortens its list, and stands without a chart too.",
  },
  variables: [
    {
      name: "--glowyx-chart-tooltip-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
    {
      name: "--glowyx-chart-tooltip-pad",
      default: "0.75rem",
      description: "The space at the sides. Above and below it is two thirds of that.",
    },
    {
      name: "--glowyx-chart-tooltip-width",
      default: "18rem",
      description: "The most width, in a chart that is wide enough for it.",
    },
  ],
} as const satisfies Item;
