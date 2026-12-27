import type { SelectionSumsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<SelectionSumsOwnProps> = {
  values: {
    type: "(string | number | boolean | Date | null | undefined)[]",
    default: "the marked cells",
    description:
      "The values to add up, such as those of the ticked rows. Without it, the marked cells of the DataGrid around it.",
  },
  show: {
    type: '("sum" | "average" | "count" | "min" | "max" | "distinct")[]',
    description: "Which figures there are, when you hold that yourself.",
  },
  defaultShow: {
    type: '("sum" | "average" | "count" | "min" | "max" | "distinct")[]',
    default: '["sum", "average", "count"]',
    description: "The ones it begins with.",
  },
  onShowChange: {
    type: "(show: SelectionSum[]) => void",
    description: "Called when somebody chooses others from the list. Keep it for their next visit.",
  },
  format: {
    type: "(value: number, kind: SelectionSum) => string",
    description: "Writes a figure, such as with a currency. What is copied stays the plain number.",
  },
  minimum: {
    type: "number",
    default: "2",
    description: "How many values it takes to show something.",
  },
  size: { type: '"sm" | "md"', default: '"sm"', description: "The height: 24 or 32px." },
  labels: {
    type: "Partial<SelectionSumsLabels>",
    description:
      "The words, for another language: sum, average, count, min, max, distinct, group, copy, copied, failed, others, working and choose.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of its numbers, also of a copied one: 1240,5 in German.",
  },
};

export default {
  kind: "component",
  id: "selection-sums",
  title: "Selection Sums",
  description: "Sum, average, count and more of the marked cells of a sheet, each to copy.",
  category: "data-display",
  keywords: [
    "quick sum",
    "spreadsheet status bar",
    "sum of selected cells",
    "average of selection",
    "autosum",
    "selection statistics",
  ],
  imports: ["SelectionSums"],
  usage:
    "export function Paid({ amounts }: { amounts: number[] }) {\n  return <SelectionSums values={amounts} />;\n}",
  examples: ["selection-sums-basic", "selection-sums-plain-table"],
  exampleTitles: {
    "selection-sums-basic": "At the foot of a sheet",
    "selection-sums-plain-table": "The ticked rows of a table",
  },
  notes: [
    {
      id: "where",
      title: "In a grid or on its own",
      text: "Inside a `DataGrid`, best in its `DataGridStatus`, it reads the marked cells by itself. Anywhere else give it `values`, such as one column of the ticked rows, and `labels.group` to say what they are.",
      code: '<DataGrid table={table} label="Prices">\n  <DataGridStatus>\n    <SelectionSums />\n  </DataGridStatus>\n</DataGrid>',
    },
    {
      id: "numbers",
      title: "What counts",
      text: 'Sum, average, lowest and highest take numbers alone. A number in a text, such as "12.50", is a text, and how many such cells there are stands beside the figures. Count takes everything that isn\'t empty. Decimals are added without the rests that computers leave: 0.1 and 0.2 make 0.3. A figure is shown rounded in an average only, and the exact one is copied.',
    },
    {
      id: "many",
      title: "Very many cells",
      text: "From 4,000 cells on they are read in pieces once the marking rests, and dots stand in place of the figures until then. The page answers meanwhile.",
    },
  ],
  props: [{ component: "SelectionSums", rows: ownProps, inherits: renderNote("div") }],
  variants: {
    axes: {
      size: ["sm", "md"],
      values: ["numbers", "mixed", "texts", "too few"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes from figure to figure, and to the list of them." },
    { keys: "Enter or Space", action: "Copies the figure, or opens the list." },
  ],
  accessibility:
    "A group named after how many cells are marked. Each figure is a button such as Sum 1,240, copy, and one without a value is disabled but can be reached. The figures are said aloud once, half a second after the marking rests, and so is what was copied. The list ticks its figures as a menu does.",
  motion: "The copy icon turns into a tick, without motion when that is reduced.",
} as const satisfies Item;
