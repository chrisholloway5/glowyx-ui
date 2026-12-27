import type { BulletChartOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows, chartDataRows } from "../shared/chart-base.ts";
import { chartColoursNote, chartRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps = {
  data: chartDataRows.data,
  index: chartDataRows.index,
  valueKey: { type: "NumericKey<T>", description: "The field with the figure." },
  targetKey: {
    type: "NumericKey<T>",
    description: "The field with its target. A row without one has no mark.",
  },
  bandsKey: {
    type: "keyof T",
    description: "A field with the ends of the ranges of the row, such as [low, middle, high].",
  },
  bands: {
    type: "readonly number[]",
    description: "The same ends for every row. From two to five ranges.",
  },
  compareKey: {
    type: "NumericKey<T>",
    description: "A field with a second figure, drawn as a dotted line.",
  },
  bandLabels: {
    type: "readonly string[]",
    default: '["Poor", "Fair", "Good"]',
    description: "What the ranges mean, from the worst: one for each range.",
  },
  lowerIsBetter: {
    type: "boolean",
    default: "false",
    description: "Less is better: the good range comes first.",
  },
  lowerIsBetterKey: { type: "keyof T", description: "A field that says it for each row." },
  valueLabel: { type: "string", default: '"Actual"', description: "Heading of the figures." },
  targetLabel: {
    type: "string",
    default: '"Target"',
    description: "Heading and key of the target.",
  },
  scale: {
    type: '"own" | "shared"',
    default: '"own"',
    description: "A scale for each row, or one for all.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Rows of bars in a table, or columns.",
  },
  detailKey: { type: "keyof T", description: "A field with a second line under the name." },
  formatKey: {
    type: "keyof T",
    description: "A field with the Intl.NumberFormatOptions of the row.",
  },
  labels: {
    type: "Partial<BulletChartLabels>",
    default: "English",
    description:
      "The other words: the range and the second figure in the head, lower is better, the summary. `summary` gets how many reach their target, how many have a target and a figure, and how many have no figure.",
  },
  label: chartRows.label,
  description: chartRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: chartBaseRows.summary,
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The bars are 16, 24 or 32px thick.",
  },
  format: chartRows.format,
  locale: chartRows.locale,
  indexLabel: chartRows.indexLabel,
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<BulletChartOwnProps>;

export default {
  kind: "chart",
  id: "bullet-chart",
  title: "Bullet Chart",
  description: "Figures against their targets and ranges, one compact row each.",
  category: "charts",
  keywords: ["bullet graph", "target vs actual", "goals", "kpi list", "performance"],
  imports: ["BulletChart"],
  usage:
    'export function Sales() {\n  return (\n    <BulletChart\n      label="Sales"\n      data={[{ team: "North", sales: 268, target: 250 }]}\n      index="team"\n      valueKey="sales"\n      targetKey="target"\n      bands={[150, 220, 300]}\n    />\n  );\n}',
  examples: ["bullet-chart-basic", "bullet-chart-own-scales", "bullet-chart-lower-is-better"],
  exampleTitles: {
    "bullet-chart-own-scales": "A unit and a scale for each row",
    "bullet-chart-lower-is-better": "Less is better, standing",
  },
  props: [{ component: "BulletChart", rows: ownProps, inherits: renderNote("figure") }],
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      bands: ["ranges", "none"],
      size: ["sm", "md", "lg"],
      state: ["default", "loading", "empty"],
    },
    except: [
      {
        when: { state: ["loading", "empty"], orientation: ["vertical"] },
        why: "Without rows nothing stands or lies.",
      },
      {
        when: { state: ["loading", "empty"], bands: ["none"] },
        why: "Without rows there are no ranges.",
      },
      {
        when: { state: ["loading", "empty"], size: ["sm", "lg"] },
        why: "Without rows there are no bars.",
      },
    ],
  },
  notes: [
    {
      id: "scales",
      title: "One scale or many",
      text: 'Each row has its own scale from zero, so that unlike units stand side by side. Pass `scale="shared"` where the rows count the same thing and their lengths are to be compared. A value past the last range makes the scale longer.',
    },
    {
      id: "borders",
      title: "Right on a border",
      text: 'A figure right on the border of two ranges is in the better one, also where less is better. A figure that would be rounded to its target gets the digits that tell them apart: "$249.6K" beside "$250K".',
    },
    layoutNote(
      "A Bullet Chart is as wide as its place. In a narrow one the target and the range stand below the bar instead of in columns.",
      "In a right-to-left page the table and its bars are mirrored.",
    ),
    chartColoursNote,
  ],
  accessibility:
    "The rows are a real table with the name, the figure, the target and the range in words, and the drawing is hidden from screen readers. Nothing needs a pointer. Standing columns are a picture, with the same table beside it for screen readers.",
} as const satisfies Item;
