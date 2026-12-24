import type { TornadoChartOwnProps } from "glowyx-ui";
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

const {
  timeZone: _timeZone,
  rowWidth: _rowWidth,
  range: _range,
  defaultRange: _defaultRange,
  onRangeChange: _onRangeChange,
  text: _text,
  ...baseRows
} = chartBaseRows;

const tornadoChartProps = {
  data: {
    type: "readonly T[]",
    description: "One row for each assumption, in any order. Yours isn't changed.",
  },
  index: { type: "LabelKey<T>", description: "The field that names the assumptions." },
  lowKey: {
    type: "NumericKey<T>",
    description:
      "The field with the result when the assumption is low. It may be the higher of the two results, as with costs.",
  },
  highKey: {
    type: "NumericKey<T>",
    description: "The field with the result when the assumption is high.",
  },
  base: {
    type: "number",
    description: "The result when every assumption is as expected. The bars begin there.",
  },
  baseLabel: { type: "string", default: '"Base"', description: "Names it above its line." },
  lowLabel: { type: "string", default: '"Low"', description: "Names the low assumption." },
  highLabel: { type: "string", default: '"High"', description: "Names the high assumption." },
  lowInputKey: {
    type: "LabelKey<T>",
    description:
      'The field with what was assumed as low, such as "3%". It stands in the tooltip and the table, and at the bars with labels="inputs".',
  },
  highInputKey: { type: "LabelKey<T>", description: "The same for high." },
  sort: {
    type: '"span" | "none"',
    default: '"span"',
    description: "The widest span on top, or the rows as given.",
  },
  measure: {
    type: '"result" | "change"',
    default: '"result"',
    description:
      "Writes the results themselves, or how far they are from the base, with their sign.",
  },
  limit: {
    type: "number",
    default: "10",
    description:
      "Most rows. Of more, those with the widest spans stay, and a line below counts the others. The table for screen readers has all.",
  },
  otherLabel: {
    type: "string",
    default: '"{count} more with a smaller span"',
    description: "That line, with a place for the number.",
  },
  labels: {
    type: '"none" | "results" | "inputs"',
    default: '"results"',
    description: "What stands at the ends of the bars.",
  },
  min: {
    type: "number",
    description:
      'The left end of the axis, with measure="change" as a difference. A result beyond it moves it. Give min and max the same distance from the base to have it in the middle.',
  },
  max: { type: "number", description: "The right end of the axis." },
  text: {
    type: "Partial<TornadoChartText>",
    description:
      "The words the chart writes itself, for another language: Span, the summary, the buttons and the hidden table.",
  },
  ...baseRows,
} satisfies PropDocs<TornadoChartOwnProps>;

export default {
  kind: "chart",
  id: "tornado-chart",
  title: "Tornado Chart",
  description: "Which assumption matters most: bars for low and high around one base result.",
  category: "charts",
  keywords: ["sensitivity analysis", "what if", "risk", "forecast", "scenario", "diverging bars"],
  imports: ["TornadoChart"],
  usage:
    'export function Worth() {\n  const assumptions = [\n    { name: "Price", low: 1200, high: 1900 },\n    { name: "Churn", low: 1700, high: 1300 },\n    { name: "Wages", low: 1600, high: 1450 },\n  ];\n\n  return (\n    <TornadoChart\n      data={assumptions}\n      index="name"\n      lowKey="low"\n      highKey="high"\n      base={1500}\n      label="What the project is worth"\n    />\n  );\n}',
  examples: [
    "tornado-chart-basic",
    "tornado-chart-inputs",
    "tornado-chart-change",
    "tornado-chart-one-side",
  ],
  props: [{ component: "TornadoChart", rows: tornadoChartProps, inherits: renderNote("figure") }],
  variants: {
    axes: {
      labels: ["none", "results", "inputs"],
      measure: ["result", "change"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected"],
    },
  },
  notes: [
    {
      id: "colours-and-sides",
      title: "Colours and sides",
      text: "A colour says whether the assumption was low or high, and never whether the result is good. Where a high assumption leads to a low result, as with most costs, the two colours change sides. That is worth seeing, so the chart doesn't sort it away.",
    },
    {
      id: "one-side",
      title: "Both results on one side",
      text: "When both results are above the base, or both below it, the two halves begin at the base and lie over each other: the one that ends first is in front and thinner. The span is the distance between the two results, not to the base.",
    },
    {
      id: "missing-results",
      title: "Missing results",
      text: "A row with one result draws that half, and its span is the distance to the base. One without any stands last.",
    },
    layoutNote(
      "A Tornado Chart is as high as its rows need, and `size` makes them 1.5, 2.25 or 3rem high.",
      "The plot doesn't mirror in a right-to-left page: small results stay on the left, while the legend, tooltip and table follow the page.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} The slider says both results with what was assumed, and the span: Price: Low ($8) 1,200, High ($12) 1,900, Span 700. Low is filled and high is a tint with an edge, so they differ without colour.`,
  motion: chartFrameMotion,
} as const satisfies Item;
