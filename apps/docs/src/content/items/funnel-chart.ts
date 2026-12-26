import type { ChartSeries, FunnelChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const funnelChartProps = {
  data: { type: "readonly T[]", description: "One row for each step, in their order." },
  index: { type: "LabelKey<T>", description: "The text or number field that names the steps." },
  series: {
    type: "ChartSeries | ChartSeries[]",
    description:
      "The number field, or two or three of them that split each step. In TypeScript, write as const after one you keep in a constant.",
  },
  shape: {
    type: '"bars" | "smooth" | "steps"',
    default: '"bars"',
    description: "Bars by themselves, or joined by curves or by straight sides.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description:
      "Whether the steps run from top to bottom or along the line. In a narrow chart they always run down.",
  },
  rate: {
    type: '"previous" | "first" | "both" | "none"',
    default: '"previous"',
    description:
      "Which shares to write: of the step before, between two steps and with the loss beside the name; of the first step, beside the name; both or none.",
  },
  align: {
    type: '"center" | "start"',
    default: '"center"',
    description:
      "Bars around a middle line, or all from one edge, where their lengths are easier to compare.",
  },
  highlightDrop: {
    type: "boolean",
    default: "false",
    description: "Marks the step before which the most are lost, with an icon and in words.",
  },
  value: {
    type: "string | null",
    description:
      "The picked step, by its text in the index field or by idKey, when you hold it. With it, with defaultValue or with onValueChange, the names are buttons.",
  },
  defaultValue: { type: "string | null", description: "The step that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the step that was picked, and with null when it is pressed again.",
  },
  idKey: {
    type: "LabelKey<T>",
    default: "the index field",
    description: "The field that tells steps apart, where two of them have the same name.",
  },
  rateLabel: {
    type: "string",
    default: '"{rate} of {name}"',
    description: "What a share is of, with places for {rate} and {name}.",
  },
  dropLabel: {
    type: "string",
    default: '"{count} lost"',
    description: "How many were lost since the step before.",
  },
  gainLabel: {
    type: "string",
    default: '"{count} more"',
    description: "How many joined, where a step is larger than the one before.",
  },
  largestDropLabel: {
    type: "string",
    default: '"Largest loss: {count}"',
    description: "The words of the loss that highlightDrop marks.",
  },
  label: { type: "string", description: "Accessible name of the chart." },
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "How high the bars are. The chart is as high as its steps need.",
  },
  format: chartBaseRows.format,
  locale: chartBaseRows.locale,
  noValueLabel: chartBaseRows.noValueLabel,
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader says for the placeholder.",
  },
  animate: chartBaseRows.animate,
} satisfies PropDocs<FunnelChartOwnProps>;

export default {
  kind: "chart",
  id: "funnel-chart",
  title: "Funnel Chart",
  description: "How many get through each step, and where the most are lost.",
  category: "charts",
  keywords: ["conversion", "conversion rate", "drop-off", "sales pipeline", "checkout steps"],
  imports: ["FunnelChart"],
  usage:
    'export function Checkout() {\n  const steps = [\n    { step: "Visit", people: 12400 },\n    { step: "Cart", people: 2900 },\n    { step: "Paid", people: 1180 },\n  ];\n\n  return (\n    <FunnelChart\n      data={steps}\n      index="step"\n      series={{ key: "people", label: "People" }}\n      label="From visit to payment"\n    />\n  );\n}',
  examples: [
    "funnel-chart-basic",
    "funnel-chart-split",
    "funnel-chart-horizontal",
    "funnel-chart-widening",
    "funnel-chart-selectable",
  ],
  props: [
    { component: "FunnelChart", rows: funnelChartProps, inherits: renderNote("figure") },
    { component: "FunnelChart series", rows: chartSeriesRows satisfies PropDocs<ChartSeries> },
  ],
  variants: {
    axes: {
      shape: ["bars", "smooth", "steps"],
      orientation: ["vertical", "horizontal"],
      rate: ["previous", "first", "both", "none"],
      size: ["sm", "md", "lg"],
    },
  },
  notes: [
    {
      id: "what-the-width-says",
      title: "What the width says",
      text: "The length of a bar is its number, measured from the widest step and not from the first. A step may be larger than the one before, when people join on the way: the funnel then widens, and the share reads 112% instead of being cut. The paler shapes that `smooth` and `steps` put between the bars only lead the eye.",
    },
    {
      id: "zero-and-missing",
      title: "Zero and missing steps",
      text: "A step of 0 keeps a thin line, and the share after it is a dash, because nobody can be a share of nobody. A step whose value is `null` isn't zero: it is hatched, says No data, and the shares and the loss that would need it are left out.",
    },
    layoutNote(
      "A Funnel Chart is as high as its steps need, and `size` sets the height of the bars. A horizontal one stands side by side from 28rem of its width, and with more than six steps from as much more as they need. In a narrower place it runs down.",
      "In a right-to-left page the steps run from right to left, or have their names on the right.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    { keys: "Tab", action: "Moves to the next step, in a chart whose steps can be picked." },
    { keys: "Enter or Space", action: "Picks the step, or lets go of it." },
  ],
  accessibility:
    "The chart is a figure named by label, with an ordered list in it. Each step reads its name, its number, its shares and its loss in one go, such as Paid: 420, 35% of Cart, 780 lost, so there is nothing to hover and no hidden table. The shapes are hidden from screen readers. Steps that can be picked are toggle buttons, and the whole step is their target. The largest loss has an icon and words besides its colour, and the parts of a split step differ by pattern.",
  motion:
    "Bars glide to their new lengths in 200 ms, and with animate set to enter they grow once when they are first seen. With reduced motion and in a hidden tab they are there at once.",
  size: {
    limit: 3_100,
    why: "It is drawn down and along the line, each in three shapes and three sizes, with shares, losses and missing steps in words.",
  },
  variables: [
    {
      name: "--glowyx-funnel-chart-step-height",
      default: "2.75rem",
      description: "The least height of a step, where the steps run down.",
      part: "funnel-chart-plot",
    },
    {
      name: "--glowyx-funnel-chart-bar-height",
      default: "11rem",
      description: "How high the bars are together, where the steps run along the line.",
      part: "funnel-chart-plot",
    },
    {
      name: "--glowyx-funnel-chart-gap",
      default: "1rem",
      description:
        "The space between two steps. Where they run along the line it is half as much again.",
      part: "funnel-chart-steps",
    },
  ],
} as const satisfies Item;
