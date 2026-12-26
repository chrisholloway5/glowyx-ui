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
  shape: {
    type: '"full" | "half"',
    default: '"full"',
    description: "A whole ring, or the upper half of one, which takes half the height.",
  },
  thickness: {
    type: '"thin" | "md" | "thick"',
    default: '"md"',
    description: "How wide the ring's band is: 8, 18 or 28% of the ring.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The most the ring grows to: 8, 12 or 16rem. The legend takes the rest.",
  },
  corner: {
    type: '"square" | "round"',
    default: '"square"',
    description:
      "Round ends lie inside their segment, so they make no value longer and touch no neighbour.",
  },
  patterns: {
    type: "boolean",
    default: "false",
    description:
      "Tells segments apart by pattern as well as by colour, in the ring and the legend.",
  },
  legend: {
    type: '"end" | "bottom" | "none"',
    default: '"end"',
    description:
      "Beside the ring, and below it in a narrow place; always below it; or not to be seen. With none the table is still there for screen readers, and the chart is only as wide as its ring.",
  },
  center: {
    type: '"total" | "largest" | "none"',
    default: '"total"',
    description:
      "What stands in the middle while no segment is pointed at or picked. With none it stays empty.",
  },
  children: {
    type: "ReactNode",
    description: "Your own content for the middle, in place of center. Screen readers read it too.",
  },
  value: {
    type: "string | null",
    description:
      "The picked segment, by its text in the index field or by idKey, when you hold it. Without onValueChange it is shown, and people can't change it.",
  },
  defaultValue: {
    type: "string | null",
    description: "The segment that is picked to begin with.",
  },
  onValueChange: {
    type: "(value) => void",
    description:
      'Called with the segment that was picked, and with null when it is pressed again. With it the names in the legend are buttons, so with legend="none" nothing can be picked.',
  },
  idKey: {
    type: "LabelKey<T>",
    default: "the index field",
    description: "The field that tells rows apart, where two of them have the same name.",
  },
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
  keywords: ["pie chart", "doughnut", "ring chart", "half donut", "share", "part of a whole"],
  imports: ["DonutChart"],
  usage:
    'export function TrafficSources() {\n  const sources = [\n    { source: "Search", visits: 4200 },\n    { source: "Direct", visits: 2600 },\n    { source: "Social", visits: 1500 },\n    { source: "Email", visits: 700 },\n  ];\n\n  return (\n    <DonutChart\n      data={sources}\n      index="source"\n      series={{ key: "visits", label: "Visits" }}\n      label="Traffic sources"\n    />\n  );\n}',
  examples: [
    "donut-chart-basic",
    "donut-chart-other",
    "donut-chart-half",
    "donut-chart-selectable",
    "donut-chart-small",
    "donut-chart-patterns",
  ],
  exampleTitles: {
    "donut-chart-half": "Half a ring",
    "donut-chart-selectable": "Filter a list",
    "donut-chart-small": "In table rows",
    "donut-chart-patterns": "Patterns, and a middle of your own",
  },
  props: [
    { component: "DonutChart", rows: donutChartProps, inherits: renderNote("figure") },
    { component: "DonutChart series", rows: donutChartSeriesProps },
  ],
  variants: {
    axes: {
      shape: ["full", "half"],
      thickness: ["thin", "md", "thick"],
      size: ["sm", "md", "lg"],
      corner: ["square", "round"],
      state: ["default", "selected", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], thickness: ["thin", "thick"] },
        why: "Without data there is no ring.",
      },
      { when: { state: ["empty"], corner: ["round"] }, why: "Without data there is no ring." },
      {
        when: { state: ["empty"], shape: ["half"], size: ["lg"] },
        why: "Without data, half of a large ring is as high as a whole small one.",
      },
    ],
  },
  notes: [
    {
      id: "picking",
      title: "Picking a segment",
      text: "With `onValueChange` or `defaultValue` each name in the legend is a button, and a click on a segment does the same. The picked one stays in the middle and at full strength while the others fade; pointing at another shows that one until the pointer leaves. Other can't be picked, because it is no row of your data. When the picked row leaves the data, nothing is drawn as picked, and your `value` stays as it is.",
    },
    layoutNote(
      `A Donut Chart's ring grows with its chart, up to 8, 12 or 16rem with \`size\`, and the legend sits beside it from 24rem of the chart's own width, or below it when narrower. In a wider chart the two stand at its start, with the space left over after them. To centre them side by side, give the chart just 24rem: \`className="mx-auto w-full max-w-sm"\`, or without Tailwind \`style={{ width: "100%", maxWidth: "24rem", marginInline: "auto" }}\`. Under 24rem, as with \`w-72\`, the ring stands in the middle, above the legend. With \`legend="none"\` the chart is as wide as its ring, which suits a table row; a width in \`className\` makes it smaller, and from 4rem on its total can be read.`,
      "In a right-to-left page the legend follows the page, and the ring still runs clockwise.",
    ),
    chartColoursNote,
  ],
  accessibility:
    "The legend is a table of each segment's label, value and share, so the ring is never the only way in. Segments follow the legend's order, clockwise from the top. Hovering shows a segment in the centre, but nothing depends on it. Where segments can be picked, their names are buttons, at least 24px high, that say whether they are pressed.",
  keyboard: [
    { keys: "Tab", action: "Where segments can be picked, moves through the names in the legend." },
    { keys: "Enter or Space", action: "Picks the segment, or lets go of it." },
  ],
  motion: chartMotionNote("Segments"),
  size: {
    limit: 3_100,
    why: "A whole ring and half a one, each in three sizes and also without data, a middle that says the picked part, and a legend whose names can be buttons.",
  },
  variables: [
    {
      name: "--glowyx-donut-chart-width",
      default: "12rem",
      description: "How wide the ring gets at most.",
      part: "donut-chart-ring",
    },
    {
      name: "--glowyx-donut-chart-gap",
      default: "1rem",
      description: "The space between the ring and its names.",
      part: "donut-chart-body",
    },
  ],
} as const satisfies Item;
