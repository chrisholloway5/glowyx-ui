import type { DonutChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, chartMotionNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const donutChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row per segment, drawn clockwise from the top in the order given. The chart never sorts. Zero, negative and missing values are listed but not drawn, and the total leaves them out.",
  },
  index: {
    type: "LabelKey<T>",
    description: "The text or number field that names each segment.",
  },
  series: {
    type: "{ key, label }",
    description:
      "The number field, and its column header in the legend. In TypeScript, write as const after an object you keep in a constant.",
  },
  label: chartRows.label,
  description: chartRows.description,
  colors: {
    type: "readonly string[]",
    default: "chart-1 to chart-5",
    description:
      "A colour for each row of data, in order: a row keeps its own when another isn't drawn. A shorter list goes to the segments as drawn and starts again past its end, as the default does past five segments.",
  },
  maxSegments: {
    type: "number",
    default: "5",
    description:
      "How many segments to draw before the rest, the smallest, merge into Other. A single one left over keeps its name and comes last. Above five, pass more colors too, because the default ones start again.",
  },
  otherLabel: {
    type: "string",
    default: '"Other"',
    description:
      "Text shown, and read, for the merged segment. Give it another name when your data has an Other of its own.",
  },
  totalLabel: {
    type: "string",
    default: '"Total"',
    description:
      "Text shown, and read, for the total. Keep it to a few words: a longer one is drawn smaller to stay inside the ring.",
  },
  shareLabel: {
    type: "string",
    default: '"Share"',
    description: "Text read as the share column's header.",
  },
  format: {
    ...chartRows.format,
    description: `${chartRows.format.description} A long total is drawn smaller to stay inside the ring, so with large amounts leave out the cents or add notation: "compact".`,
  },
  locale: chartRows.locale,
  indexLabel: chartRows.indexLabel,
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
} satisfies PropDocs<DonutChartOwnProps<object>>;

const donutChartSeriesProps = {
  key: { type: "string", description: "The number field this series draws." },
  label: { type: "string", description: "Its name, read as the header of the value column." },
} satisfies PropDocs<DonutChartOwnProps<object>["series"]>;

export default {
  kind: "chart",
  id: "donut-chart",
  title: "Donut Chart",
  description: "Parts of a whole as a ring, with a legend that lists each value and its share.",
  category: "charts",
  keywords: ["pie chart", "doughnut", "ring chart", "share", "part of a whole"],
  imports: ["DonutChart"],
  usage:
    'export function TrafficSources() {\n  const sources = [\n    { source: "Search", visits: 4200 },\n    { source: "Direct", visits: 2600 },\n    { source: "Social", visits: 1500 },\n    { source: "Email", visits: 700 },\n  ];\n\n  return (\n    <DonutChart\n      data={sources}\n      index="source"\n      series={{ key: "visits", label: "Visits" }}\n      label="Traffic sources"\n    />\n  );\n}',
  examples: ["donut-chart-basic", "donut-chart-other"],
  props: [
    { component: "DonutChart", rows: donutChartProps, inherits: renderNote("figure") },
    { component: "DonutChart series", rows: donutChartSeriesProps },
  ],
  // "rest": there are more rows than segments, and what is left over is drawn as one.
  variants: { axes: { segments: [2, 3, 4, 5], rest: [false, true] } },
  notes: [
    layoutNote(
      `A Donut Chart's ring grows with its chart, up to 12rem, and the legend sits beside it from 24rem of the chart's own width, or below it when narrower. In a wider chart the two stand at its start, with the space left over after them. To centre them side by side, give the chart just 24rem: \`className="mx-auto w-full max-w-sm"\`, or without Tailwind \`style={{ width: "100%", maxWidth: "24rem", marginInline: "auto" }}\`. Under 24rem, as with \`w-72\`, the ring stands in the middle, above the legend.`,
      "In a right-to-left page the legend follows the page, and the ring still runs clockwise.",
    ),
    chartColoursNote,
  ],
  accessibility:
    "The legend is a table of each segment's label, value and share, so the ring is never the only way in. Segments follow the legend's order, clockwise from the top. Hovering shows a segment in the centre, but nothing depends on it.",
  motion: chartMotionNote("Segments"),
} as const satisfies Item;
