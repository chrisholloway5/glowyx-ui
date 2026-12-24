import type { CandlestickChartOwnProps } from "glowyx-ui";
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

const candlestickChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row for each period, the oldest first. Where more than 400 show, several rows become one candle.",
  },
  index: {
    type: "LabelKey<T> | TimeKey<T>",
    description:
      'The field that names the periods: a date as text, such as "2026-03-10" or "2026-03-10T09:00", or any other name.',
  },
  openKey: { type: "NumericKey<T>", default: '"open"', description: "The field with the open." },
  highKey: { type: "NumericKey<T>", default: '"high"', description: "The field with the high." },
  lowKey: { type: "NumericKey<T>", default: '"low"', description: "The field with the low." },
  closeKey: { type: "NumericKey<T>", default: '"close"', description: "The field with the close." },
  volumeKey: {
    type: "NumericKey<T>",
    description:
      "The field with what was traded, for quiet bars in the lowest fifth of the plot. They have no axis: the tooltip has their numbers.",
  },
  type: {
    type: '"candle" | "hollow" | "bar" | "close-line"',
    default: '"candle"',
    description:
      "Tinted bodies that rise and full ones that fall; rising ones empty; lines with a tick at the open and the close; or only the closing prices.",
  },
  indexScale: {
    type: '"label" | "time"',
    default: '"label"',
    description:
      "Rows one after the other, so that nights and weekends leave no holes, or at their true distance.",
  },
  averages: {
    type: "{ size: number; label: string }[]",
    default: "[]",
    description:
      "Moving averages of the close, over so many rows. They count the rows before the shown part too, so zooming in changes none.",
  },
  lastPrice: {
    type: "boolean",
    default: "true",
    description: "A line at the last close of the data, with its price on the axis.",
  },
  baseline: {
    type: '"data" | "zero"',
    default: '"data"',
    description: "Whether the axis fits the prices or begins at zero.",
  },
  volumeFormat: {
    type: "Intl.NumberFormatOptions",
    default: "compact, such as 1.2M",
    description: "How the volume is written beside a row. The table has it in full.",
  },
  priceLabel: {
    type: "string",
    default: '"Price"',
    description: "The name of the candles in the legend.",
  },
  openLabel: { type: "string", default: '"Open"', description: "Stands before the open." },
  highLabel: { type: "string", default: '"High"', description: "Stands before the high." },
  lowLabel: { type: "string", default: '"Low"', description: "Stands before the low." },
  closeLabel: { type: "string", default: '"Close"', description: "Stands before the close." },
  volumeLabel: { type: "string", default: '"Volume"', description: "Stands before the volume." },
  changeLabel: {
    type: "string",
    default: '"Change"',
    description: "Stands before the way from the open to the close, in percent.",
  },
  faultLabel: {
    type: "string",
    default: '"High is below low"',
    description: "Stands for a row that isn't drawn because its high is below its low.",
  },
  gatheredLabel: {
    type: "string",
    default: '"{from} to {to}, {count} rows"',
    description: "The name of a candle that several rows went into.",
  },
  ...chartBaseRows,
  guide: { ...chartBaseRows.guide, default: '"both"' },
} satisfies PropDocs<CandlestickChartOwnProps>;

export default {
  kind: "chart",
  id: "candlestick-chart",
  title: "Candlestick Chart",
  description: "Shows the open, high, low and close of each period, with volume and averages.",
  category: "charts",
  keywords: ["ohlc", "stock chart", "price chart", "trading", "candles", "volume", "finance"],
  imports: ["CandlestickChart"],
  usage:
    'export function Price() {\n  const prices = [\n    { day: "2026-02-06", open: 40, high: 44, low: 39, close: 43 },\n    { day: "2026-02-09", open: 43, high: 45, low: 40, close: 41 },\n    { day: "2026-02-10", open: 41, high: 43, low: 40, close: 42 },\n  ];\n\n  return <CandlestickChart data={prices} index="day" label="Price of oats, by day" />;\n}',
  examples: [
    "candlestick-chart-basic",
    "candlestick-chart-volume",
    "candlestick-chart-zoom",
    "candlestick-chart-bars",
    "candlestick-chart-line",
    "candlestick-chart-averaged",
  ],
  props: [
    {
      component: "CandlestickChart",
      rows: candlestickChartProps,
      inherits: renderNote("figure"),
    },
  ],
  variants: {
    axes: {
      type: ["candle", "hollow", "bar", "close-line"],
      volume: ["without", "with"],
      averages: ["without", "with"],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "many-rows",
      title: "Many rows",
      text: "Where more than 400 rows show, two, three or more of them become one candle, with the first open, the highest high, the lowest low, the last close and the sum of the volume. Its name says so, such as Mar 1, 2023 to Mar 3, 2023, 3 rows. Zoom in with `range` or a `ChartZoom`, and each row has its own candle again.",
    },
    {
      id: "wrong-rows",
      title: "Rows that are wrong",
      text: "A row that lacks a price leaves its place empty. One whose high is below its low isn't drawn either, and the tooltip and the table say why, since a chart that swapped the two would hide the fault in your data. A row that opens and closes at one price is a cross.",
    },
    {
      id: "up-is-red",
      title: "Markets where red is up",
      text: 'Green rises and red falls. For readers in China, Japan or Korea swap the two colours around the chart: `style={{ "--chart-up": "var(--destructive)", "--chart-down": "var(--success)" }}`. Nobody needs the colours to read the chart: a body that falls is full, and one that rises is not.',
    },
    {
      id: "averaged-candles",
      title: "Averaged candles",
      text: "`averagedCandles` turns the rows into Heikin-Ashi candles, which show a trend with less noise. Say in the `description` that they aren't prices, and pass `lastPrice={false}`, since the last of them is no price either.",
    },
    layoutNote(
      "A Candlestick Chart is 16rem tall, or 10 and 24rem with `size`. Pass `className` to change that, such as `h-80`. A candle is always an odd number of whole pixels wide, so its wick stands in the middle.",
      "The plot doesn't mirror in a right-to-left page: time runs from left to right in it, as in every price chart, and the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} The slider reads the four prices, the change and the volume of a row. A falling body is full and a rising one is not, so that rise and fall differ without their colours.`,
  motion: chartFrameMotion,
  size: {
    limit: 3_800,
    why: "It draws candles, bars and volume and puts six facts of a row into words. All it reckons is in Candlestick Rows already.",
  },
} as const satisfies Item;
