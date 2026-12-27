import type { WaffleChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const waffleChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row per part, in the order it fills the squares. The chart never sorts. Zero, negative and missing values are listed and have no square. Of more than eight parts, the smallest merge into Other.",
  },
  index: {
    type: "LabelKey<T>",
    description: "The text or number field that names each part.",
  },
  series: {
    type: "{ key, label }",
    description: "The number field, and its column header in the legend.",
  },
  colors: {
    type: "readonly string[]",
    default: "the eight chart colours",
    description:
      "A colour for each row of data, in order: a row keeps its own when another has no square. A shorter list starts again past its end.",
  },
  total: {
    type: "number",
    default: "the sum of the parts",
    description:
      "The whole, when the parts don't fill it. The rest of the squares are muted. Parts that are more than it fill every square, and the text tells the true figure.",
  },
  cells: {
    type: "number",
    default: "100",
    description:
      "How many squares there are. With another number each stands for a real thing, such as a seat: say which with unitLabel.",
  },
  columns: { type: "number", default: "10", description: "How many stand beside each other." },
  direction: {
    type: '"rows" | "columns"',
    default: '"rows"',
    description: "Fills row by row from the bottom up, or column by column from the left.",
  },
  mark: {
    type: '"square" | "circle" | ReactElement',
    default: '"square"',
    description:
      "What stands for a unit. An icon of your own is an svg with a viewBox that draws in currentColor, such as one of lucide-react; it is in the page once, however many there are.",
  },
  legend: {
    type: '"end" | "bottom" | "none"',
    default: '"end"',
    description:
      "Beside the squares, and below them in a narrow place; always below them; or not to be seen. With none there is still a table for screen readers, and the chart is only as wide as its squares.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The most the squares grow to: 8, 12 or 16rem wide. The legend takes the rest.",
  },
  unitLabel: {
    type: "string",
    description: 'Says below the squares what one stands for, such as "Each square is 1%".',
  },
  value: {
    type: "string | null",
    description:
      "The picked part, by its text in the index field or by idKey, when you hold it. Without onValueChange it is shown, and people can't change it.",
  },
  defaultValue: { type: "string | null", description: "The part that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description:
      'Called with the part that was picked, and with null when it is pressed again. With it the names in the legend are buttons, so with legend="none" nothing can be picked.',
  },
  idKey: {
    type: "LabelKey<T>",
    default: "the index field",
    description: "The field that tells rows apart, where two of them have the same name.",
  },
  label: { type: "string", description: "Accessible name of the chart, and of its table." },
  description: {
    ...chartRows.description,
    description: "What the chart shows, read after its name in place of the summary.",
  },
  showLabel: {
    type: "boolean",
    default: "false",
    description: "Writes label and description above the chart.",
  },
  summary: {
    type: "boolean",
    default: "true",
    description: "Without a description, says in a sentence what the chart shows.",
  },
  partText: {
    type: "string",
    default: '"{value} of {total}"',
    description: "That sentence for a single part of a total. {label} and {share} work too.",
  },
  largestText: {
    type: "string",
    default: '"{label} is the largest part: {value}, {share}."',
    description: "That sentence for several parts.",
  },
  otherLabel: {
    type: "string",
    default: '"Other"',
    description: "Names the merged part of more than eight.",
  },
  totalLabel: {
    type: "string",
    default: '"Total"',
    description: "Read as the header of the table's last row.",
  },
  shareLabel: {
    type: "string",
    default: '"Share"',
    description: "Read as the share column's header.",
  },
  format: chartRows.format,
  locale: chartRows.locale,
  indexLabel: chartRows.indexLabel,
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
  loading: {
    type: "boolean",
    default: "false",
    description: "Whether the data is on its way: without any yet, a quiet placeholder stands in.",
  },
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader says for the placeholder.",
  },
} satisfies PropDocs<WaffleChartOwnProps<object>>;

const waffleChartSeriesProps = {
  key: { type: "string", description: "The number field this chart draws." },
  label: { type: "string", description: "Its name, read as the header of the value column." },
} satisfies PropDocs<WaffleChartOwnProps<object>["series"]>;

export default {
  kind: "chart",
  id: "waffle-chart",
  title: "Waffle Chart",
  description: "A share as filled squares out of a hundred, easier to read than an angle.",
  category: "charts",
  keywords: ["square pie", "pictogram", "icon array", "dot matrix", "percentage grid", "share"],
  imports: ["WaffleChart"],
  usage:
    'export function EnergyMix() {\n  const sources = [\n    { source: "Wind", share: 34 },\n    { source: "Solar", share: 27 },\n    { source: "Hydro", share: 21 },\n    { source: "Gas", share: 18 },\n  ];\n\n  return (\n    <WaffleChart\n      data={sources}\n      index="source"\n      series={{ key: "share", label: "Share" }}\n      label="Energy by source"\n      unitLabel="Each square is 1%"\n    />\n  );\n}',
  examples: [
    "waffle-chart-basic",
    "waffle-chart-one-share",
    "waffle-chart-icons",
    "waffle-chart-seats",
  ],
  exampleTitles: {
    "waffle-chart-one-share": "One share",
    "waffle-chart-icons": "Three in ten people",
    "waffle-chart-seats": "Real things, to pick from",
  },
  props: [
    { component: "WaffleChart", rows: waffleChartProps, inherits: renderNote("figure") },
    { component: "WaffleChart series", rows: waffleChartSeriesProps },
  ],
  variants: {
    axes: {
      mark: ["square", "circle", "icon"],
      direction: ["rows", "columns"],
      legend: ["end", "bottom", "none"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "over", "empty"],
    },
    except: [
      {
        when: { mark: ["circle", "icon"], legend: ["bottom", "none"] },
        why: "The legend goes to the same places whatever the mark is.",
      },
      {
        when: { legend: ["none"], state: ["selected"] },
        why: "Without a legend there is nothing to pick from.",
      },
      {
        when: { state: ["empty"], mark: ["circle", "icon"] },
        why: "Without data there are no squares.",
      },
      {
        when: { state: ["empty"], direction: ["columns"] },
        why: "Without data there are no squares.",
      },
      {
        when: { state: ["empty"], legend: ["bottom", "none"] },
        why: "Without data there is no legend.",
      },
    ],
  },
  notes: [
    {
      id: "counting",
      title: "How squares are given out",
      text: "The squares always add up to `cells`. Each part gets its whole ones, and those left over go to the parts that are nearest to their next one. A part above zero has at least one square, taken from the largest, and its share is written as `<1%`. In the same way a `total` that isn't quite reached keeps one muted square, and its shares never read 100% together.",
    },
    {
      id: "waffle-or-donut",
      title: "Waffle or donut",
      text: 'A Waffle Chart lets people count, so it suits a single share, and shares that are close to one another. It takes the same `data`, `index` and `series` as a Donut Chart and is as wide, so the two can take each other\'s place in a card. For "3 in 10 people" set `total` and `cells` to 10 and pass an icon as `mark`.',
    },
    layoutNote(
      'The squares grow with the chart, up to 8, 12 or 16rem with `size`, and the legend sits beside them from 24rem of the chart\'s own width, or below them when narrower. With `legend="none"` the chart is as wide as its squares.',
      "In a right-to-left page the legend follows the page, and the squares still fill from the left.",
    ),
    chartColoursNote,
  ],
  accessibility:
    "The legend is a table of each part's name, value and share, so the squares are never the only way in, and they are hidden from screen readers. A single part of a total is said as a sentence, such as 31 of 100. Parts are blocks in the legend's order, and in forced colours squares and circles have patterns too, in the legend as well. An icon has none there, so use it for one part. Where parts can be picked, their names are buttons, at least 24px high, that say whether they are pressed.",
  keyboard: [
    { keys: "Tab", action: "Where parts can be picked, moves through the names in the legend." },
    { keys: "Enter or Space", action: "Picks the part, or lets go of it." },
  ],
  motion:
    "Squares never move. While one part is pointed at or picked the others fade in 150 ms, and at once with reduced motion.",
  size: {
    limit: 3_200,
    why: "It draws the squares with their patterns and any icon, and a legend whose names can be picked.",
  },
  variables: [
    {
      name: "--glowyx-waffle-chart-width",
      default: "12rem",
      description: "How wide the grid gets at most.",
      part: ["waffle-chart-box", "waffle-chart"],
    },
    {
      name: "--glowyx-waffle-chart-gap",
      default: "1rem",
      description: "The space between the grid and its names.",
      part: "waffle-chart-body",
    },
  ],
} as const satisfies Item;
