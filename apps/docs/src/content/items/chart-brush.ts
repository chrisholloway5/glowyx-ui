import type { ChartBrushOwnProps, ChartRangePresetsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const rows = {
  data: {
    type: "readonly T[]",
    description: "The rows, for one that stands by itself. Inside a chart they are the chart's.",
  },
  index: {
    type: "LabelKey<T>",
    description: "The field that names each row, for one that stands by itself.",
  },
  indexScale: {
    type: '"label" | "time" | "number"',
    default: '"label"',
    description: "What that field is.",
  },
  range: {
    type: "ChartRange",
    description:
      "The stretch that shows, in the units of the index axis: row numbers, times in milliseconds or numbers. With it, it changes only through this prop.",
  },
  defaultRange: {
    type: "ChartRange",
    default: "null",
    description: "The stretch to begin with. null is all.",
  },
  onRangeChange: {
    type: "(range: ChartRange) => void",
    description: "The stretch that is wanted: by the reader, or because the data moved on.",
  },
  timeZone: {
    type: "string",
    default: '"UTC"',
    description: "The clock that times are cut and written on.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of dates and numbers. Default the reader's own.",
  },
} satisfies Record<string, PropRow>;

const brushRows: PropDocs<ChartBrushOwnProps> = {
  preview: {
    type: '"line" | "bar" | "none"',
    default: '"line"',
    description: "How the overview draws the series. Hidden series are left out.",
  },
  label: {
    type: "string",
    description:
      'The name of the two sliders together. Default "Range of" and the chart\'s name, or "Range".',
  },
  fromLabel: { type: "string", default: '"Start"', description: "The name of the first slider." },
  toLabel: { type: "string", default: '"End"', description: "The name of the second slider." },
  onRangeCommitted: {
    type: "(range: ChartRange) => void",
    description:
      "Once a drag that moved something is let go of, and after each key: the moment to load finer data. Keep the old rows until the new ones are there: an empty chart draws no brush, and the focus goes with it.",
  },
  series: {
    type: "readonly ChartSeries[]",
    description: "What the overview draws, for one that stands by itself.",
  },
  minSpan: {
    type: "number",
    default: "2",
    description:
      "The shortest stretch of one that stands by itself, in steps from row to row: 2 is three rows.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "2 or 3rem high." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Can be read but not moved. The focus stays where it is.",
  },
  labels: {
    type: "Partial<ChartBrushLabels>",
    description:
      "For one that stands by itself, the sentence that is said once the stretch rests: showing(from, to, count, total).",
  },
  ...rows,
};

const presetRows: PropDocs<ChartRangePresetsOwnProps> = {
  options: {
    type: "readonly { label: string; value: number | null }[]",
    description:
      "The choices: so many rows counted back from the latest, or days on an axis of times. null is all.",
  },
  label: { type: "string", default: '"Range shown"', description: "The name of the choices." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "As Segmented Control has it.",
  },
  disabled: { type: "boolean", default: "false", description: "Can't be chosen." },
  ...rows,
};

export default {
  kind: "chart",
  id: "chart-brush",
  title: "Chart Brush",
  description: "A small overview under a chart whose window picks the stretch the chart shows.",
  category: "charts",
  keywords: ["range selector", "brush", "overview chart", "zoom window", "date range presets"],
  imports: ["AreaChart", "ChartBrush"],
  usage:
    'export function Visits() {\n  const days = Array.from({ length: 90 }, (_, i) => ({\n    day: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(),\n    visits: 400 + ((i * 37) % 90),\n  }));\n\n  return (\n    <AreaChart\n      data={days}\n      index="day"\n      indexScale="time"\n      series={[{ key: "visits", label: "Visits" }]}\n      label="Visits by day"\n    >\n      <ChartBrush />\n    </AreaChart>\n  );\n}',
  examples: ["chart-brush-basic", "chart-brush-presets", "chart-brush-two-charts"],
  props: [
    { component: "ChartBrush", rows: brushRows, inherits: renderNote("div") },
    { component: "ChartRangePresets", rows: presetRows, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      preview: ["line", "bar", "none"],
      size: ["sm", "md"],
      state: ["all", "a stretch"],
    },
  },
  notes: [
    {
      id: "in-a-chart",
      title: "In a chart",
      text: "It stands inside a chart on a Chart Frame, such as Area Chart, as a child, and shows the chart's own `range`: a Chart Zoom and your buttons move the same one. By itself it takes `data`, `index` and `series`, and you hand its `range` to each chart that should follow.",
    },
    {
      id: "presets",
      title: "Presets",
      text: "`ChartRangePresets` counts back from the latest row: rows, or days on an axis of times, cut on the clock of `timeZone`. The one that shows what you see is marked, and none when the stretch is your own. A stretch that ends at the latest row moves on when rows are added.",
    },
    {
      id: "touch",
      title: "On a touch screen",
      text: "A sideways drag moves the window, and an up and down one scrolls the page. The ends are 24 px wide. Round a narrow window they stand further out, and the 24 px between them move it.",
    },
    {
      id: "gaps",
      title: "Gaps and many rows",
      text: "A missing value breaks the line of the overview, and a value between two gaps is a dot. With thousands of rows the overview keeps each stretch's highest and lowest.",
    },
    layoutNote(
      'The overview is 32 or 48 px high and as wide as its place. Inside a chart the plot gives it that height: a small chart takes `size="sm"` or a height in its `className`.',
      "The time runs from left to right on every page, in the overview as in the plot.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Arrow Left or Right", action: "Moves the focused end by one row. Up and Down too." },
    { keys: "Page Up or Page Down", action: "Moves it by a tenth of the rows." },
    {
      keys: "Home or End",
      action: "Moves it to the first or the last row that it can have: the ends don't cross.",
    },
    { keys: "Escape", action: "Gives up the drag that is going on." },
  ],
  accessibility:
    "Two sliders, Start and End, in a named group, and each says the name of its row. The overview is for the eye alone: the chart has the numbers. The window is a border in forced colours. It runs from left to right on every page, as the plot does.",
  motion: "The window follows the hand at once, and the chart once a frame. Nothing glides.",
} as const satisfies Item;
