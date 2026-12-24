import type { CorrelationMatrixOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { matrixKeyboard, matrixMotion, matrixRows } from "../shared/matrices.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const correlationMatrixProps = {
  names: { type: "readonly string[]", description: "The measures." },
  matrix: {
    type: "readonly (readonly (number | null)[])[]",
    description:
      "A row for each measure, with its correlation to each other one from -1 to 1. One half will do. null, and a number that can't be a correlation, is hatched.",
  },
  part: {
    type: '"lower" | "upper" | "full"',
    default: '"lower"',
    description:
      "The half below the diagonal, the one above, or both. A half has the names on the diagonal; with full they stand at the side and above.",
  },
  mark: {
    type: '"cell" | "circle" | "number"',
    default: '"cell"',
    description: "A filled cell, a circle whose area grows with the strength, or the number alone.",
  },
  showValues: {
    type: '"auto" | "always" | "never"',
    default: '"auto"',
    description:
      "Whether numbers are written in the cells. auto writes them where they fit, with fewer than twelve measures, and not on circles. In forced colours they always are.",
  },
  diagonal: {
    type: "boolean",
    default: "false",
    description: "Whether each measure's tie to itself has a cell, which is always 1.",
  },
  order: {
    type: '"data" | "strength"',
    default: '"data"',
    description:
      "The order of names, or related measures side by side: the strongest pair first, then always the measure with the strongest tie to either end.",
  },
  significant: {
    type: "(boolean | null)[][]",
    description:
      "false for each pair that may be chance. Its cell is faded, has a question mark behind the number, and tooltip and slider say it. correlations works it out with test.",
  },
  counts: {
    type: "number[][]",
    description: "How many rows each pair was worked out from, for tooltip and slider.",
  },
  digits: { type: "number", default: "2", description: "How many decimals are written." },
  legend: matrixRows.legend,
  value: {
    type: "string | null",
    description:
      'The picked pair as "first:second", in the order of names, when you hold it. With it, with defaultValue or with onValueChange, pairs can be picked.',
  },
  defaultValue: { type: "string | null", description: "The pair that is picked to begin with." },
  onValueChange: {
    type: "(value, pair) => void",
    description:
      "Called with the picked pair, and with null when it is pressed again. pair has first, second, value, text, strength, count and chance.",
  },
  strengthLabels: {
    type: "[none, weak, medium, strong]",
    default: '["none", "weak", "medium", "strong"]',
    description: "The words for up to 0.1, 0.4, 0.7 and 1, on either side of 0.",
  },
  pairLabel: {
    type: "string",
    default: '"{first} and {second}"',
    description: "What a pair is called.",
  },
  pairText: {
    type: "(pair) => string",
    description:
      'What the slider says, in place of "Price and Rating: 0.62, medium, 140 rows, may be chance".',
  },
  countLabel: {
    type: "string",
    default: '"{count} rows"',
    description: "What was counted, such as days or people.",
  },
  chanceLabel: {
    type: "string",
    default: '"May be chance"',
    description: "Explains the question mark.",
  },
  extremesLabel: {
    type: "string",
    default: '"Highest: {highest} for {highestAt}. Lowest: {lowest} for {lowestAt}."',
    description: "The summary for screen readers.",
  },
  actionText: matrixRows.actionText,
  hintLabel: {
    type: "string",
    default: '"Point at a cell to select it"',
    description: "What stands there before a pair was pointed at.",
  },
  label: chartBaseRows.label,
  description: chartBaseRows.description,
  showLabel: chartBaseRows.showLabel,
  summary: {
    type: "boolean",
    default: "true",
    description:
      "Without a description, tells screen readers which pairs have the highest and the lowest number.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "Cells grow with the chart up to 1.75, 2.5 or 3.5rem in height, and are as wide as their numbers need.",
  },
  locale: chartBaseRows.locale,
  indexLabel: {
    type: "string",
    default: '"Measure"',
    description: "Header of the table's first column.",
  },
  noValueLabel: chartBaseRows.noValueLabel,
  emptyLabel: chartBaseRows.emptyLabel,
  loading: chartBaseRows.loading,
  loadingLabel: chartBaseRows.loadingLabel,
} satisfies PropDocs<CorrelationMatrixOwnProps>;

export default {
  kind: "chart",
  id: "correlation-matrix",
  title: "Correlation Matrix",
  description: "How strongly each pair of measures moves together, from -1 to 1.",
  category: "charts",
  keywords: ["correlogram", "correlation heatmap", "pearson", "spearman", "statistics", "pairs"],
  imports: ["CorrelationMatrix"],
  usage:
    'export function ShopMeasures() {\n  return (\n    <CorrelationMatrix\n      names={["Price", "Rating", "Returns"]}\n      matrix={[\n        [1, 0.34, -0.21],\n        [0.34, 1, -0.74],\n        [-0.21, -0.74, 1],\n      ]}\n      label="What goes together in the shop"\n    />\n  );\n}',
  examples: [
    "correlation-matrix-basic",
    "correlation-matrix-from-rows",
    "correlation-matrix-significant",
    "correlation-matrix-circles",
  ],
  exampleTitles: {
    "correlation-matrix-from-rows": "Worked out from rows",
    "correlation-matrix-significant": "Pairs that may be chance",
  },
  props: [
    {
      component: "CorrelationMatrix",
      rows: correlationMatrixProps,
      inherits: renderNote("figure"),
    },
  ],
  variants: {
    axes: {
      part: ["lower", "upper", "full"],
      mark: ["cell", "circle", "number"],
      order: ["data", "strength"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "empty"],
    },
    except: [
      {
        when: { state: ["selected"], order: ["strength"] },
        why: "The outline of a picked pair is the same in any order.",
      },
      {
        when: { state: ["empty"], part: ["upper", "full"] },
        why: "Without measures all look alike.",
      },
      { when: { state: ["empty"], mark: ["circle", "number"] }, why: "The same." },
      { when: { state: ["empty"], order: ["strength"] }, why: "The same." },
      { when: { state: ["empty"], size: ["sm", "lg"] }, why: "The same." },
    ],
  },
  notes: [
    {
      id: "one-scale",
      title: "Always from -1 to 1",
      text: "The colours never stretch to the data. On a scale that fits it, 0.2 would have the strongest colour wherever nothing is stronger. The steps meet at 0.1, 0.4 and 0.7 on both sides, and each has a word: none, weak, medium and strong. What counts as strong differs from field to field, so change the words with `strengthLabels` where yours are others. The colours are read from `--chart-diverging-1` to `--chart-diverging-7`.",
    },
    {
      id: "from-rows",
      title: "Working out the numbers",
      text: "`correlations(rows, keys, options)` gives `names`, `matrix` and `counts`, to be spread into the chart. It has no state, so a server can call it. Each pair uses the rows that have both values, and needs three of them. A measure that never changes gets `null`. The method `pearson` looks for a straight line; `spearman` compares ranks, which suits outliers and what grows together but not in a line. With `test: true` the answer has `significant`, too, at the usual 5%.",
      code: 'const result = correlations(rows, ["rent", "size", "floor"], { method: "spearman", test: true });\n\n<CorrelationMatrix {...result} label="What makes a flat dear" />',
    },
    {
      id: "chance",
      title: "What a number doesn't say",
      text: "Two measures that move together needn't cause one another. With ten measures there are 45 pairs, and at 5% about two of them look like more than chance without being it. So show `counts` and `significant` when there are few rows, and look at a pair as a scatter plot before you act on it.",
    },
    layoutNote(
      "The cells share the width of the chart, and stop growing at a height that `size` sets. They are never narrower than 24 pixels: a chart with more measures than fit scrolls sideways inside itself. From twelve measures on the numbers stand in the tooltip only.",
      "In a right-to-left page the measures run from the right, and the arrow keys follow them.",
    ),
    chartColoursNote,
  ],
  keyboard: matrixKeyboard(
    "pair",
    "the first or the picked pair",
    "Moves up or down by a tenth of the rows.",
  ),
  accessibility:
    "The chart is a figure named by label, and described by description or by a sentence on the highest and the lowest number. The cells are one stop in the Tab order, a slider that moves in both directions and says the pair, its number and the number in a word, such as Price and Rating: 0.62, medium. A table with the whole matrix follows for screen readers, whichever half is drawn. The two directions differ in lightness as little as they do in strength, so the sign is always written with the number. Pairs that may be chance have a question mark besides their faded colour. Touch users tap a cell; where pairs can be picked, a second tap or the button below picks it. In forced colours every number is written and every cell has a border.",
  motion: matrixMotion,
} as const satisfies Item;
