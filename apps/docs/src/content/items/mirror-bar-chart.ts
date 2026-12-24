import type { MirrorBarChartOwnProps, MirrorBarChartSide } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  chartAccessibility,
  chartBaseRows,
  chartFrameMotion,
  chartKeyboard,
} from "../shared/chart-base.ts";
import { chartColoursNote, chartSeriesRows, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const {
  legend: _legend,
  legendPlacement: _placement,
  hiddenSeries: _hidden,
  defaultHiddenSeries: _defaultHidden,
  onHiddenSeriesChange: _onHidden,
  guide: _guide,
  ...baseRows
} = chartBaseRows;

const mirrorBarChartProps = {
  data: { type: "readonly T[]", description: "One row for each pair of bars." },
  index: {
    type: "LabelKey<T>",
    description: "The text or number field that names each row, such as an age group.",
  },
  sides: {
    type: "[MirrorBarChartSide, MirrorBarChartSide]",
    description:
      "The two sides, both as positive numbers: the first goes to the left, or up, and the second to the right, or down. A number below zero counts as missing.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Rows below each other, or side by side with one side up and the other down.",
  },
  names: {
    type: '"middle" | "start"',
    default: '"middle"',
    description:
      "Where the names stand in a horizontal chart: between the two sides, or before both. A chart under 24rem has its middle names above their bars, unless they are joined. With middle names the icons of indexAxis don't show.",
  },
  measure: {
    type: '"value" | "percent"',
    default: '"value"',
    description:
      "The numbers as they are, or each as its part of all rows and both sides, with the number after it in grey.",
  },
  compare: {
    type: "{ sides: [key, key]; label: string }",
    description:
      "Two more fields, drawn as outlines over the bars in the same scale, such as an earlier year.",
  },
  labels: {
    type: '"none" | "values"',
    default: '"none"',
    description: "Writes the values at the ends of the bars.",
  },
  joined: {
    type: "boolean",
    default: "false",
    description:
      "Leaves no gap between the rows, for age groups. Above 40 rows the chart stays about as high, and every fifth row has its name.",
  },
  order: {
    type: '"given" | "reversed"',
    default: '"given"',
    description: '"reversed" starts with the last row, for ages with the youngest below.',
  },
  ...baseRows,
} satisfies PropDocs<MirrorBarChartOwnProps>;

export default {
  kind: "chart",
  id: "mirror-bar-chart",
  title: "Mirror Bar Chart",
  description:
    "Two sides growing out from a shared middle, such as age groups or money in and out.",
  category: "charts",
  keywords: [
    "population pyramid",
    "age pyramid",
    "butterfly chart",
    "tornado chart",
    "back to back bars",
  ],
  imports: ["MirrorBarChart"],
  usage:
    'export function Residents() {\n  const ages = [\n    { age: "0 to 19", women: 4450, men: 4680 },\n    { age: "20 to 59", women: 12220, men: 11920 },\n    { age: "60 and over", women: 5040, men: 4030 },\n  ];\n\n  return (\n    <MirrorBarChart\n      data={ages}\n      index="age"\n      sides={[\n        { key: "women", label: "Women" },\n        { key: "men", label: "Men" },\n      ]}\n      label="Residents by age"\n    />\n  );\n}',
  examples: [
    "mirror-bar-chart-ages",
    "mirror-bar-chart-compare",
    "mirror-bar-chart-money",
    "mirror-bar-chart-percent",
  ],
  props: [
    { component: "MirrorBarChart", rows: mirrorBarChartProps, inherits: renderNote("figure") },
    {
      component: "MirrorBarChart sides",
      rows: chartSeriesRows satisfies PropDocs<MirrorBarChartSide>,
    },
  ],
  variants: {
    axes: {
      orientation: ["horizontal", "vertical"],
      names: ["middle", "start"],
      joined: ["separate", "joined"],
      measure: ["value", "percent"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { orientation: ["vertical"], names: ["start"] },
        why: "An upright chart has its names below the plot.",
      },
    ],
  },
  notes: [
    {
      id: "one-scale",
      title: "One scale for both sides",
      text: 'Both sides always end at the same value, since a longer bar has to mean more on either side. So there is no way to give one of them a scale of its own. If one is much larger than the other, `measure="percent"` doesn\'t change that: compare two Bar Charts instead.',
    },
    {
      id: "annotations-in-a-mirror",
      title: "Annotations",
      text: 'Lines, bands and events on the index axis work as in every chart. Averages, medians and trends are left out, because such a line would stand on one side for both. Between middle names a value has two places, so there lines, bands and notes at a value are left out too. With `names="start"` or upright they are drawn, a value below zero is one of the side to the left or down, and both sides then reach as far as the furthest line.',
    },
    layoutNote(
      'A horizontal chart is as high as its rows need: 2, 2.5 or 3rem for each with `size`, a little less with `names="start"`, or 1 to 1.5rem when `joined`. An upright one is 10, 16 or 24rem tall.',
      "In a right-to-left page the sides stay where they are, and so do the arrow keys.",
    ),
    chartColoursNote,
  ],
  keyboard: chartKeyboard,
  accessibility: `${chartAccessibility} Each row reads as 30 to 39: Women 3,460, Men 3,390, without a minus sign for either. The sides differ by place and by fill, not by colour alone, and what they are compared with is an outline.`,
  motion: chartFrameMotion,
  size: {
    limit: 3_500,
    why: "The two halves, the names between them, the axis counted from zero to both sides and the comparison are its own.",
  },
} as const satisfies Item;
