import type { ChartOptionsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<ChartOptionsOwnProps> = {
  options: {
    type: "readonly ChartOption[]",
    description:
      'The choices: { id, label, kind: "period" | "choice" | "toggle" | "view", choices, priority }. A choice with `disabled` as a sentence can\'t be taken, and says why. The lowest priority gives way first.',
  },
  value: {
    type: "Record<string, string | boolean>",
    description: "The values by id. With it they change only through this prop.",
  },
  defaultValue: {
    type: "Record<string, string | boolean>",
    default: "defaults",
    description: "The values to begin with.",
  },
  onValueChange: {
    type: "(value, { id }) => void",
    description:
      'Every value, also of an option that isn\'t offered just now, and the id that changed, or null after "Back to normal".',
  },
  defaults: {
    type: "Record<string, string | boolean>",
    default: "defaultValue",
    description:
      'What "changed" counts from and "Back to normal" goes to. Else the first choice of each, and off.',
  },
  label: { type: "string", description: "The chart's name, for the name of the row." },
  size: { type: '"sm" | "md"', default: '"md"', description: "How big the controls are." },
  disabled: { type: "boolean", default: "false", description: "Nothing can be changed." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the count. Default the reader's own.",
  },
  labels: {
    type: "Partial<ChartOptionsLabels>",
    description: "The words: group(chart), more(changed, written) and reset.",
  },
};

export default {
  kind: "chart",
  id: "chart-options",
  title: "Chart Options",
  description: "The row above a chart: period, by day or week, compared with what, and drawn how.",
  category: "charts",
  keywords: ["chart toolbar", "chart controls", "period picker", "group by", "chart type switch"],
  imports: ["ChartOptions"],
  clientUsage: true,
  usage:
    'export function Options() {\n  return (\n    <ChartOptions\n      label="Sales"\n      options={[\n        {\n          id: "view",\n          label: "Show as",\n          kind: "view",\n          choices: [\n            { value: "bars", label: "Bars" },\n            { value: "table", label: "Table" },\n          ],\n        },\n      ]}\n      onValueChange={(value) => console.log(value)}\n    />\n  );\n}',
  examples: ["chart-options-basic", "chart-options-narrow"],
  props: [{ component: "ChartOptions", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["sm", "md"], state: ["normal", "changed", "disabled"] } },
  notes: [
    {
      id: "what-it-does",
      title: "It changes no data",
      text: 'The row hands you the choices; your app asks for the numbers and draws them. For `"table"` show the chart\'s numbers as a table, such as a Chart Table. When a new period forbids a chosen value, change that value too: the row keeps what it was given.',
    },
    layoutNote(
      "Controls that have no room in one line go into a button that opens them, the lowest priority first. The button says how many of all the choices differ from `defaults`.",
      "From right to left the row begins at the right.",
    ),
    chartColoursNote,
  ],
  accessibility:
    "A group named after the chart, with each control named after its option. Why a choice can't be taken stands under the row of segments, or in the option of a list.",
} as const satisfies Item;
