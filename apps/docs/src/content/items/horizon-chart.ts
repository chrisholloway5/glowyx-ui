import type { HorizonChartOwnProps, HorizonChartSeries } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartAccessibility, chartBaseRows, chartDataRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const {
  // Rows that are folded have no value axis, no gridlines, and names of their own in place of a legend.
  animate: _animate,
  grid: _grid,
  guide: _guide,
  legend: _legend,
  legendPlacement: _legendPlacement,
  rowWidth: _rowWidth,
  size: _size,
  valueAxis: _valueAxis,
  ...baseRows
} = chartBaseRows;

const horizonChartProps = {
  data: chartDataRows.data,
  index: chartDataRows.index,
  series: {
    type: "HorizonChartSeries[]",
    description: "What is watched, one thin row for each: the number field and its name.",
  },
  indexScale: chartDataRows.indexScale,
  bands: {
    type: "2 | 3 | 4",
    default: "3",
    description:
      "Into how many bands the values are cut. More show more detail, and take longer to read.",
  },
  bandSize: {
    type: "number",
    default: "a round number that fits the data",
    description:
      "How much one band holds, for limits that stay as the data moves on. It holds for every row, also with scale own.",
  },
  scale: {
    type: '"shared" | "own"',
    default: '"shared"',
    description:
      "The same bands for all rows, which can then be compared, or for each row its own, for rows of different kinds.",
  },
  center: {
    type: "number",
    default: "0",
    description:
      "The value the bands are counted from: up in the first colour, and down in the second.",
  },
  negative: {
    type: '"mirror" | "offset"',
    default: '"mirror"',
    description:
      "Values below the center rise from the row's lower edge as the others do, or hang from its upper one.",
  },
  rowHeight: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Rows of 20, 28 or 40px, 2px apart.",
  },
  showValue: {
    type: "boolean",
    default: "true",
    description: "Writes each row's latest value at its end, or the one at the moment one is on.",
  },
  sort: {
    type: '"given" | "last" | "peak"',
    default: '"given"',
    description:
      "The rows as given, the highest latest value first, or the one that goes furthest from the center first.",
  },
  colors: {
    type: "[above: string, below: string]",
    default: "var(--chart-1), var(--chart-2)",
    description: "Any CSS colours for what is above the center and below it.",
  },
  help: {
    type: "boolean",
    default: "true",
    description: "Writes above the rows what the colours stand for.",
  },
  helpText: {
    type: "string",
    description:
      "The key's sentence, for another language or to say it your way. An empty text leaves only the colours.",
  },
  keyWords: {
    type: "[low: string, high: string]",
    default: '"Low", "High"',
    description: "The ends of the key where each row has bands of its own.",
  },
  rangeLabel: {
    type: "(from, to) => string",
    default: '"0 to 40"',
    description:
      "What a screen reader says of a band in the key. from or to is null for one without an end.",
  },
  ...baseRows,
  indexAxis: {
    type: 'Omit<ChartIndexAxisProps, "angle" | "group">',
    description: "The names of the moments, above the rows: labels, title and icons.",
  },
  tooltip: {
    type: "boolean",
    default: "true",
    description: "Shows the value of the row and the moment one is on.",
  },
  annotations: {
    type: "HorizonChartAnnotation[]",
    description:
      "Events, and lines and shaded stretches at moments, as plain data. A value has no height of its own here.",
  },
} satisfies PropDocs<HorizonChartOwnProps>;

const seriesRows = {
  key: { type: "string", description: "The number field that the row reads." },
  label: { type: "string", description: "Its name beside the row, in the tooltip and the table." },
} satisfies PropDocs<HorizonChartSeries>;

export default {
  kind: "chart",
  id: "horizon-chart",
  title: "Horizon Chart",
  description: "Dozens of time series in thin rows, by folding high values into stronger layers.",
  category: "charts",
  keywords: ["time series", "monitoring", "servers", "small multiples", "folded area", "dense"],
  imports: ["HorizonChart"],
  usage:
    'export function Servers() {\n  const load = [\n    { time: "09:00", web: 21, mail: 12, db: 64 },\n    { time: "10:00", web: 48, mail: 15, db: 71 },\n    { time: "11:00", web: 83, mail: 11, db: 92 },\n    { time: "12:00", web: 57, mail: 19, db: 78 },\n  ];\n\n  return (\n    <HorizonChart\n      data={load}\n      index="time"\n      series={[\n        { key: "web", label: "Web" },\n        { key: "mail", label: "Mail" },\n        { key: "db", label: "Database" },\n      ]}\n      label="Load by server"\n      format={{ style: "unit", unit: "percent" }}\n    />\n  );\n}',
  examples: [
    "horizon-chart-basic",
    "horizon-chart-change",
    "horizon-chart-live",
    "horizon-chart-sorted",
  ],
  props: [
    { component: "HorizonChart", rows: horizonChartProps, inherits: renderNote("figure") },
    { component: "HorizonChart series", rows: seriesRows },
  ],
  variants: {
    axes: {
      bands: [2, 3, 4],
      rowHeight: ["sm", "md", "lg"],
      negative: ["mirror", "offset"],
      scale: ["shared", "own"],
    },
  },
  notes: [
    {
      id: "reading",
      title: "How to read it",
      text: "The values are cut into bands of one size, and the bands are laid over each other in the same thin row. A value of two and a half bands fills the row twice, and half of it once more in the strongest colour. That shows a line three times as high in the same room, but readers who have never met it can't guess it: keep the key until yours know it. For fewer than about eight series, lines are easier to read.",
    },
    {
      id: "live-data",
      title: "Data that moves on",
      text: "The size of a band follows the highest value in `data`. When a peak leaves the data, the bands get smaller and every row changes its colours. For live data set `bandSize`: what goes past the last band leaves its row full, and the key says so. With `sort` the rows change places as the data does, so leave it out where people watch one of them.",
    },
    {
      id: "gaps",
      title: "Gaps and zero",
      text: "A row has a hairline along its lower edge wherever its value is known. Zero is that line alone. A gap has nothing, a dash at the row's end while the reader is on it, and No data in the tooltip and the table.",
    },
    layoutNote(
      "A Horizon Chart is as high as its rows, so give it no height; for a long one put it in a Scroll Area. The names of the moments stay at the top while the rows scroll by, on the colour of a card. In a chart under 28rem the names lie on the oldest part of their rows.",
      "The plot doesn't mirror in a right-to-left page, so the rows, their names and the arrow keys follow the screen, while the key, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the plot, at the latest moment, or at the one you left." },
    { keys: "Arrow Right or Arrow Left", action: "Moves to the next or the previous moment." },
    {
      keys: "Arrow Down or Arrow Up",
      action: "Goes through the rows, and past the last one back to all of them.",
    },
    { keys: "Page Up or Page Down", action: "Jumps a tenth of the moments." },
    { keys: "Home or End", action: "Moves to the first or the last moment." },
    { keys: "Enter or Space", action: "Picks the moment, in a chart where they can be picked." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility: `${chartAccessibility} The slider goes along time and says the highest and the lowest value of the moment; Arrow Down and Arrow Up go to one row, which it then names first. The bands differ by lightness, and values below the center have stripes as well as a colour of their own. The key is a list that says the range of each band.`,
  motion:
    "Nothing glides: a value on its way through the bands would flash through their colours. New data is there at once.",
  size: {
    limit: 5_000,
    why: "Folded rows, the key that explains them, the names and values beside them, and a time axis that stays at the top are drawn here: no other chart has them.",
  },
} as const satisfies Item;
