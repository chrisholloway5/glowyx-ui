import type { VariantMatrixOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<VariantMatrixOwnProps> = {
  options: {
    type: "readonly ProductOption[]",
    description:
      "One to three things to choose about the product: { name, label?, values }. The first goes across, the second down, a third makes groups of rows. One alone is a list. A value may have a color, which is drawn as a dot.",
  },
  variants: {
    type: "readonly VariantMatrixVariant[]",
    description:
      "Everything that is made: { id, options, price?, available?, stock?, max?, min?, step? }. A combination without a variant is hatched and has no input.",
  },
  value: {
    type: "Readonly<Record<string, number>>",
    description: "How many of each, by the variant's id, when you control it.",
  },
  defaultValue: {
    type: "Readonly<Record<string, number>>",
    default: "{}",
    description: "How many of each at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value: VariantMatrixValue, details: VariantMatrixChange) => void",
    description:
      'Runs with each number that is typed or pasted. Variants with 0 aren\'t in the value. details has the ids that changed, the event and the reason: "input", "step", "paste" or "round".',
  },
  onValueCommitted: {
    type: "(value: VariantMatrixValue) => void",
    description:
      "Runs when a changed cell is left, and after pasting or a step by Alt and an arrow: the moment to save.",
  },
  onPasteCells: {
    type: "(cells: readonly (readonly string[])[]) => readonly (readonly string[])[] | null",
    description:
      "Gets the cells copied from a spreadsheet, row by row, before they are filled in. Return others, or null to fill in nothing.",
  },
  showStock: {
    type: "boolean",
    default: "true",
    description: "Shows how many there are under each number.",
  },
  showPrice: {
    type: "boolean",
    default: "false",
    description: "Shows the price of one under each number.",
  },
  totals: {
    type: "boolean",
    default: "true",
    description:
      "Adds the sums of each row, each column and all, in pieces and in money. Without a price for all that is ordered, there is no money.",
  },
  tiers: {
    type: "readonly PriceTier[]",
    description:
      "Prices the sum of all pieces by steps, in place of the variants' own prices, and shows them as Price Tiers does.",
  },
  mode: {
    type: '"volume" | "graduated"',
    default: '"volume"',
    description: "How the steps are meant, as in Price Tiers.",
  },
  maxHeight: {
    type: "number | string",
    description:
      "The most height the table takes, in px or as CSS. It then scrolls, and its head and first column stay in sight.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the inputs, 32 or 40px.",
  },
  currency: {
    type: "string",
    description:
      'An ISO 4217 code such as "EUR". Default: the MoneyProvider\'s. One is needed as soon as there are prices.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language numbers are written and read in. Default: the visitor's.",
  },
  name: {
    type: "string",
    description: "The name in the form's data. Each number is one entry, id:quantity.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "At least one piece has to be ordered.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes every cell out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description:
      "Shows the numbers without inputs, for an order that is finished. They are still sent.",
  },
  labels: {
    type: "Partial<VariantMatrixLabels>",
    description:
      "The words: name, quantity, total, soldOut and missing are texts; cell, stock, pack, packs, least, only, above, aboveMore, rounded, pasted and sum are functions that get the written numbers.",
  },
  tierLabels: {
    type: "Partial<PriceTiersLabels>",
    description: "The words of the steps' prices, as in Price Tiers.",
  },
};

export default {
  kind: "component",
  id: "variant-matrix",
  title: "Variant Matrix",
  description: "Orders many variants at once: sizes across, colours down, a number in each cell.",
  category: "commerce",
  keywords: [
    "bulk order",
    "wholesale",
    "order grid",
    "size and colour grid",
    "size matrix",
    "b2b",
    "quantity table",
  ],
  imports: ["VariantMatrix"],
  size: {
    limit: 7600,
    why: "A whole order sheet: a table that turns into a list, pasting from spreadsheets, packs, stock, sums in pieces and money, and the words for all of it.",
  },
  usage:
    'const options = [\n  { name: "Size", values: [{ value: "S" }, { value: "M" }] },\n  { name: "Colour", values: [{ value: "Navy", color: "#24365e" }, { value: "Clay" }] },\n];\nconst variants = [\n  { id: "navy-s", options: { Size: "S", Colour: "Navy" }, stock: 40 },\n  { id: "navy-m", options: { Size: "M", Colour: "Navy" }, stock: 12 },\n  { id: "clay-m", options: { Size: "M", Colour: "Clay" }, stock: 25 },\n];\n\nexport function ShirtOrder() {\n  return <VariantMatrix options={options} variants={variants} name="shirts" />;\n}',
  examples: [
    "variant-matrix-basic",
    "variant-matrix-with-tiers",
    "variant-matrix-paste",
    "variant-matrix-boxes",
    "variant-matrix-finished",
  ],
  exampleTitles: {
    "variant-matrix-with-tiers": "The sum sets the price",
    "variant-matrix-paste": "From a spreadsheet, with a third option",
    "variant-matrix-boxes": "Only in sixes, in a form",
    "variant-matrix-finished": "An order that is finished",
  },
  notes: [
    {
      id: "too-many",
      title: "More than there is",
      text: "A number above the stock stays as it was typed, since the buyer may want to split it. The cell and a line under the table say how many there are, and a form isn't sent until it is put right. Check the stock on your server all the same: it may have changed meanwhile.",
    },
    {
      id: "pasting",
      title: "Pasting",
      text: "Cells copied from a spreadsheet are filled in from the present cell on, within its group of rows. An empty cell empties. 1.200 is twelve hundred in German and a little more than one in English: `locale` decides. Whatever has no cell or is no number is left out, and one line tells how many.",
    },
    {
      id: "packs",
      title: "Packs and the least",
      text: "With `step: 6` a 13 becomes 18 when the cell is left, and a line says so. While somebody types nothing is changed, so `onValueChange` may hand on the 13 first. Save in `onValueCommitted`.",
    },
    {
      id: "sending",
      title: "What a form gets",
      text: 'One entry for each number, such as `navy-s:12`: on the server, `formData.getAll("shirts")` has them all. The number stands after the last colon.',
    },
    {
      id: "many",
      title: "A thousand cells",
      text: "Make `options`, `variants` and `labels` outside the component, or with `useMemo`. Then a number draws its own row and the sums again, and not the whole table.",
    },
  ],
  props: [
    {
      component: "VariantMatrix",
      rows: props,
      inherits: {
        text: "className, ref and any other attribute of a div go to the element around it, aria-label, aria-labelledby and aria-describedby to the table. For one variant at a time take a",
        label: "Quantity Stepper",
        href: "/docs/components/quantity-stepper/",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      options: ["one option", "two options", "three options"],
      state: ["empty", "filled", "above the stock", "read only"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the next cell across, then to the next row." },
    { keys: "Enter, Down", action: "Go to the cell below, over what isn't made." },
    { keys: "Shift + Enter, Up", action: "Go to the cell above." },
    { keys: "Alt + Up, Alt + Down", action: "Add or take away one, or one pack." },
    { keys: "Ctrl or Command + V", action: "Fills in copied cells from the present one on." },
  ],
  accessibility:
    "A table with row and column heads. Each input is named by both and by what stands under it: Blue, M, quantity, 14 in stock. All inputs are in the Tab order, as in a form. A number that is too high is marked as invalid, with an icon and words beside the colour, and is said once when the cell is left. The total is said when the numbers have rested for a second and a half. On a narrow container the table is drawn as a list, and stays a table for a screen reader.",
  motion: "The line round a cell changes over 150 ms, and at once with reduced motion.",
} as const satisfies Item;
