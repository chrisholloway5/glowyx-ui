import type {
  ChartExportOwnProps,
  ChartToCsvOptions,
  UseChartExportOptions,
  UseChartExportReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const options = {
  fileName: {
    type: "string",
    default: "from the chart's name",
    description: 'The file\'s name without its ending. "Revenue by month" gives revenue-by-month.',
  },
  scale: {
    type: "number",
    default: "2",
    description: "How many pixels a PNG has for each on the page.",
  },
  background: {
    type: '"card" | "transparent"',
    default: '"card"',
    description: "What lies behind the chart in the picture.",
  },
  include: {
    type: '("title" | "legend")[]',
    default: '["title", "legend"]',
    description: "What stands around the drawing.",
  },
  title: {
    type: "string",
    default: "the chart's name",
    description: "The heading in the picture.",
  },
  source: {
    type: "string",
    description: "Where the numbers come from, in small grey text below the drawing.",
  },
  data: {
    type: "readonly object[]",
    description:
      "The rows behind the chart, for the files with data. A button inside the chart needs none.",
  },
  columns: {
    type: "readonly TableFileColumn[]",
    default: "every field that a cell can hold",
    description: "Which fields of data the file has, each with a label and a value(row).",
  },
} satisfies PropDocs<UseChartExportOptions>;

const props = {
  target: {
    type: "RefObject<Element>",
    default: "the chart around it, or the nearest one",
    description:
      "The chart, or an element around several, such as a Chart Group, for one picture of all.",
  },
  formats: {
    type: '("png" | "svg" | "csv" | "copy-image" | "copy-data" | "print")[]',
    default: '["png", "svg", "csv"]',
    description: "What the menu offers, in this order.",
  },
  ...options,
  trigger: {
    type: '"icon" | "text"',
    default: '"icon"',
    description: "What the button shows: an icon, or a word beside it.",
  },
  variant: {
    type: '"ghost" | "outline" | "secondary" | "default" | "destructive" | "link"',
    default: '"ghost"',
    description: "How much the button stands out.",
  },
  size: { type: '"sm" | "md"', default: '"sm"', description: "32 or 40px high." },
  container: {
    type: "Element | RefObject<Element> | null",
    default: "above the plot's end",
    description:
      "For a button that is a child of the chart: the element to stand in, such as the header of a card.",
  },
  labels: {
    type: "Partial<ChartExportLabels>",
    description:
      "The words, for another language: trigger, text, png, svg, csv, copyImage, copyData, print, saved(name), copied and failed.",
  },
  onExportError: {
    type: "(error, format) => void",
    description: "Called with the reason when something didn't work. The menu has said so already.",
  },
} satisfies PropDocs<ChartExportOwnProps>;

const result = {
  toBlob: {
    type: '(format: "png" | "svg" | "csv") => Promise<Blob>',
    description: "The file itself. It rejects when the chart isn't on the page.",
  },
  download: {
    type: '(format: "png" | "svg" | "csv") => Promise<string>',
    description: "Saves the file, and answers with its name.",
  },
  copy: {
    type: '(kind: "image" | "data") => Promise<void>',
    description:
      "Puts the picture or the rows on the clipboard. Call it in a press. It rejects when the browser refuses.",
  },
  pending: { type: "boolean", description: "Whether one of them is being made." },
} satisfies PropDocs<UseChartExportReturn>;

const csvOptions = {
  format: {
    type: '"csv" | "tsv"',
    default: '"csv"',
    description: "Text with tabs is what a spreadsheet takes from the clipboard.",
  },
  indexLabel: {
    type: "string",
    default: "empty, or what the chart's table has",
    description: "Heads the first column.",
  },
  separator: {
    type: '"," | ";" | "\\t" | "|"',
    default: '","',
    description: 'Where the decimal sign is a comma, spreadsheets expect ";".',
  },
  decimal: { type: '"." | ","', default: '"."', description: "The sign before the decimals." },
  header: { type: "boolean", default: "true", description: "Whether the first line has names." },
  bom: {
    type: "boolean",
    default: "true",
    description: "Whether to begin with a byte order mark, without which Excel garbles accents.",
  },
  formulas: {
    type: '"escape" | "keep"',
    default: '"escape"',
    description:
      "Puts an apostrophe before a text such as =1+1, which a spreadsheet would run, or leaves it.",
  },
} satisfies PropDocs<ChartToCsvOptions>;

export default {
  kind: "chart",
  id: "chart-export",
  title: "Chart Export",
  description: "Saves a chart as PNG, SVG or CSV, copies it, or prints it, exactly as it looks.",
  category: "charts",
  keywords: [
    "download chart",
    "chart to image",
    "save as png",
    "export svg",
    "chart to csv",
    "copy chart",
    "print chart",
  ],
  imports: [
    "Card",
    "CardAction",
    "CardContent",
    "CardHeader",
    "CardTitle",
    "ChartExport",
    "LineChart",
  ],
  usage:
    'const rows = [\n  { month: "Jan", orders: 128 },\n  { month: "Feb", orders: 164 },\n  { month: "Mar", orders: 151 },\n];\n\nexport function Orders() {\n  return (\n    <Card>\n      <CardHeader>\n        <CardTitle>Orders</CardTitle>\n        <CardAction>\n          <ChartExport data={rows} />\n        </CardAction>\n      </CardHeader>\n      <CardContent>\n        <LineChart\n          data={rows}\n          index="month"\n          series={[{ key: "orders", label: "Orders" }]}\n          label="Orders by month"\n        />\n      </CardContent>\n    </Card>\n  );\n}',
  examples: [
    "chart-export-basic",
    "chart-export-in-a-chart",
    "chart-export-everything",
    "chart-export-data",
    "chart-export-own-button",
  ],
  exampleTitles: {
    "chart-export-in-a-chart": "Inside a chart",
    "chart-export-everything": "Everything it can do, and a source",
    "chart-export-data": "Only the data",
    "chart-export-own-button": "A button of your own",
  },
  props: [
    { component: "ChartExport", rows: props, inherits: everyPropOf("button", "Base UI's Button") },
    { component: "useChartExport options", rows: options },
    { component: "useChartExport result", rows: result },
    { component: "chartToCsv options", rows: csvOptions },
  ],
  variants: {
    axes: {
      trigger: ["icon", "text"],
      variant: ["ghost", "outline", "secondary", "default"],
      size: ["sm", "md"],
      state: ["default", "disabled"],
    },
  },
  notes: [
    {
      id: "in-a-chart",
      title: "In a chart",
      text: "In the header of a card it finds the chart by itself: the first one in the smallest part of the page that has one. Give a `target` where that isn't the one you mean, and for a Sparkline, which it passes by. As a child of a chart on a Chart Frame, such as Area Chart, it stands above the plot, or in the `container` you name, and the data has the rows and the series that show.",
    },
    {
      id: "picture",
      title: "What is in the picture",
      text: "The chart as it stands on the page, in its colours and its mode, with its name on top. All of it is there, also what one has to scroll to. Tooltips, guides and buttons stay out, and so does what you hide on paper with `print:hidden`. What stands beside the chart isn't there either, such as the path above a Drill-Down Bar Chart: name the open branch in `title`.",
    },
    {
      id: "svg",
      title: "The SVG",
      text: "It has real lines, boxes and texts, with plain colours and no classes, so drawing and office programs can open it and change it. Its texts keep their width, also in a program that lacks your font. `chartToSvg(element, options)` gives it as text.",
    },
    {
      id: "fonts",
      title: "Fonts in the PNG",
      text: "Web fonts from your own site are drawn into the picture. One from another site can't be read, unless that site allows it, and the next font of your list takes its place.",
    },
    {
      id: "data",
      title: "Raw numbers",
      text: "With `data`, or inside the chart, the file has the numbers as you gave them. Without either it has the texts of the chart's hidden table, such as $1,250, and for very long data only a summary. A text that a spreadsheet would run as a formula gets an apostrophe before it.",
    },
    {
      id: "clipboard",
      title: "Copying a picture",
      text: "Browsers allow it on https only. Where it isn't possible, the menu leaves the item out.",
    },
  ],
  keyboard: [
    { keys: "Enter, Space or Arrow Down", action: "On the button, opens the menu." },
    { keys: "Arrow Up or Arrow Down", action: "Moves between the items." },
    { keys: "Enter or Space", action: "Saves, copies or prints." },
    { keys: "Escape", action: "Closes the menu." },
  ],
  accessibility:
    "The button and its menu are named Export chart. Once the file is there the menu closes, the focus is back on the button, and what happened is said, such as Saved as revenue-by-month.png. When it fails the menu stays open with a line that says so. The SVG has the chart's name as its title and the chart's description or summary as its description.",
  motion:
    "The arrow turns into a spinner only when a file takes longer than a fifth of a second, and into a tick for two seconds after it. With reduced motion the spinner stands still.",
} as const satisfies Item;
