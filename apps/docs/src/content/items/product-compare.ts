import type { ProductCompareOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<ProductCompareOwnProps> = {
  label: {
    type: "string",
    required: true,
    description: 'Names the table for screen readers, such as "Three desk lamps".',
  },
  items: {
    type: "ProductCompareItem[]",
    required: true,
    description:
      "What is compared, in the order of the columns: id, name, href for its own page, and image, detail and action, which stand below the name in this order.",
  },
  groups: {
    type: "ProductCompareGroup[]",
    required: true,
    description:
      "The rows, in groups with a label, rows and defaultOpen. A label folds its group. A row has a label, the values by the id of the product, and help, format, better and same.",
  },
  differencesOnly: {
    type: "boolean",
    description: "Whether rows that are the same for all are left out, when you keep it yourself.",
  },
  defaultDifferencesOnly: {
    type: "boolean",
    default: "false",
    description: "Whether they are left out at first.",
  },
  onDifferencesOnlyChange: {
    type: "(differencesOnly: boolean) => void",
    description: "Called when somebody presses the switch.",
  },
  showDifferencesSwitch: {
    type: "boolean",
    default: "true",
    description: "Shows the switch, with two products or more.",
  },
  highlight: {
    type: "string | null",
    description: "The id of a product whose column is tinted and marked as recommended.",
  },
  onRemove: {
    type: "(id: string) => void",
    description:
      "Called for a press on a product's cross. Take it out of items. Without it there is no cross.",
  },
  onAdd: {
    type: "() => void",
    description:
      "Called for a press on the button that adds one: open your search or list. Without it there is no button, as when there are as many as you allow.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description: "Rows of 48 or 36px.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Without it, the visitor's own.",
  },
  labels: {
    type: "Partial<ProductCompareLabels>",
    description:
      'The words, for another language. Texts: differences, allSame, yes, no, unknown, best, highlight, feature, overview, add and empty. Functions: hidden, about, column, remove and removed. Defaults: "Only differences", "They are the same in all of this", "Yes", "No", "Not known", "Best", "Recommended", "Feature", "Overview", "Add a product", "Nothing to compare yet", "3 rows are the same", "About weight", "Product in column 1", "Remove Arlo", "Arlo removed".',
  },
};

export default {
  kind: "component",
  id: "product-compare",
  title: "Product Compare",
  description: "Sets products or plans side by side, row by row, and shows what differs.",
  category: "commerce",
  keywords: ["comparison table", "compare products", "plans", "features", "side by side", "specs"],
  imports: ["ProductCompare"],
  usage:
    'const lamps = [\n  { id: "arlo", name: "Arlo" },\n  { id: "bern", name: "Bern" },\n];\n\nconst groups = [\n  {\n    rows: [\n      { label: "Brightness", values: { arlo: "450 lm", bern: "800 lm" } },\n      { label: "Dimmer", values: { arlo: true, bern: false } },\n    ],\n  },\n];\n\nexport function Lamps() {\n  return <ProductCompare label="Two desk lamps" items={lamps} groups={groups} />;\n}',
  examples: [
    "product-compare-basic",
    "product-compare-plans",
    "product-compare-change",
    "product-compare-gather",
  ],
  exampleTitles: {
    "product-compare-plans": "What each plan holds",
    "product-compare-change": "Taking products out and in",
    "product-compare-gather": "Gather from a list, then compare",
  },
  notes: [
    {
      id: "missing",
      title: "Not known isn't no",
      text: "A value that is `null`, empty or left out reads “Not known”, and `false` a dash that is read as “No”. A shop that shows both alike tells people that a lamp has no dimmer when nobody has looked. A row in which one value isn't known counts as a difference.",
    },
    {
      id: "best-value",
      title: "Which value is best",
      text: 'Nothing is marked unless a row says `better: "high"` or `better: "low"`, since more megapixels or more gears aren\'t better for everybody. It needs numbers from every product: write them as numbers, with `format` for the unit. When several share the best, all of them are marked.',
    },
    {
      id: "comparing",
      title: "How values are compared",
      text: 'Texts, numbers, true and false are compared as they are: 24 and "24" differ. Two elements always differ, so give such a row `same` when they show the same.',
    },
    {
      id: "phones",
      title: "On a phone",
      text: "Below 36rem of its own width each label stands above its values, and two products show at a time. With three or more, a list in place of each name takes another product there. With more room all columns show, and where they still don't fit, the table scrolls sideways under labels that stay.",
    },
    {
      id: "sticky-names",
      title: "Names that stay",
      text: "The names stay at the top while the page scrolls, below a header of yours that writes `--glowyx-inset-top`. They can't while the table scrolls sideways, nor inside a box that hides what overflows.",
    },
  ],
  props: [
    {
      component: "ProductCompare",
      rows: { ...rows, render: renderRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      density: ["comfortable", "compact"],
      highlight: ["none", "one column"],
      state: ["all rows", "only differences", "one product", "folded group"],
    },
  },
  size: {
    limit: 3900,
    why: "A table that changes its form on a phone, with a head that stays, a switch, groups that fold and lists that change a column.",
  },
  keyboard: [
    {
      keys: "Space",
      action: "On the switch, leaves out the rows that are the same, or brings them back.",
    },
    {
      keys: "Enter or Space",
      action: "On a group's head, folds it. On a cross, takes the product out.",
    },
    {
      keys: "ArrowUp and ArrowDown",
      action: "On a phone, in the list over a column, take another product.",
    },
  ],
  accessibility:
    "It is one table at every width: products are the heads of the columns, features the heads of the rows, so a screen reader names both for each cell. Check and dash are read as “Yes” and “No”, and the best value has the word “Best” beside it. How many rows the switch leaves out and which product was removed are said politely. After a product is removed the focus is on the cross of the next one.",
  motion:
    "Only the small arrow of a group turns, within 150 ms. With reduced motion it is there at once.",
} as const satisfies Item;
