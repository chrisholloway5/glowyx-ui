import type {
  DescriptionItemOwnProps,
  DescriptionListItem,
  DescriptionListOwnProps,
  DescriptionTermOwnProps,
  DescriptionValueOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<DescriptionListOwnProps> = {
  items: {
    type: "readonly DescriptionListItem[]",
    description: "The pairs as data, in place of DescriptionItems. Their fields are below.",
  },
  layout: {
    type: '"stacked" | "side" | "between" | "table" | "inline"',
    default: '"stacked"',
    description:
      "Where a value stands: under its term, beside it, at the far end of the line, in a table with lines, or right behind it with all pairs in one wrapping line.",
  },
  columns: {
    type: '1 | 2 | 3 | "auto"',
    default: "1",
    description:
      "How many pairs stand beside each other where there is room. auto takes as many as fit. between and inline have no columns.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the text and of the gaps.",
  },
  lines: {
    type: "boolean",
    default: "false",
    description: "Draws lines between the pairs. The layout table always has them.",
  },
  termWidth: {
    type: "string",
    default: '"10rem"',
    description: "The width of the terms in side and table, and never more than two fifths.",
  },
  empty: { type: "ReactNode", description: "What items show without a value. Default: a dash." },
  emptyLabel: {
    type: "string",
    default: '"No value"',
    description: "What screen readers read for that dash.",
  },
  copyLabel: {
    type: "(term: string) => string",
    description:
      'Names the copy buttons of the items after their terms. Default: "Copy" and the term.',
  },
};

const itemFields: PropDocs<DescriptionListItem> = {
  term: { type: "ReactNode", description: "Required. The name." },
  value: { type: "ReactNode", description: "The value." },
  copy: { type: "string", description: "The text that a button behind the value copies." },
  icon: { type: "ReactNode", description: "Stands before the term." },
  span: { type: 'number | "full"', default: "1", description: "How many columns it takes." },
  id: {
    type: "string",
    description: "Tells it from the others when they change places. Default: its place.",
  },
};

const pairProps: PropDocs<DescriptionItemOwnProps> = {
  span: {
    type: 'number | "full"',
    default: "1",
    description:
      "How many columns it takes, up to those there are, and at most 3. full takes the whole row.",
  },
};

const termProps: PropDocs<DescriptionTermOwnProps> = {
  icon: {
    type: "ReactNode",
    description: "Stands before the words, and is hidden from screen readers.",
  },
};

const valueProps: PropDocs<DescriptionValueOwnProps> = {
  copy: { type: "string", description: "Adds a button that copies this text." },
  copyLabel: {
    type: "string",
    description: 'The button\'s name. Default: "Copy" and the term in the same DescriptionItem.',
  },
  empty: {
    type: "ReactNode",
    description:
      "Shown when there is no value: null, undefined, true, false or a blank text. Default: a dash.",
  },
  emptyLabel: {
    type: "string",
    default: '"No value"',
    description: "What screen readers read for that dash.",
  },
  truncate: {
    type: "boolean",
    default: "false",
    description:
      "Keeps it on one line, and cuts what doesn't fit. A plain text shows whole in a tooltip.",
  },
};

export default {
  kind: "component",
  id: "description-list",
  title: "Description List",
  description: "Names and values of one thing, such as an order's number, date and address.",
  category: "data-display",
  keywords: [
    "key value",
    "details",
    "definition list",
    "properties",
    "metadata",
    "summary list",
    "receipt",
    "data list",
  ],
  imports: ["DescriptionList"],
  usage:
    '<DescriptionList\n  layout="side"\n  aria-label="Order"\n  items={[\n    { term: "Order number", value: "A-10428", copy: "A-10428" },\n    { term: "Placed", value: "24 December 2026" },\n    { term: "Note", value: "" },\n  ]}\n/>',
  examples: [
    "description-list-order",
    "description-list-two-columns",
    "description-list-receipt",
    "description-list-table",
    "description-list-with-actions",
  ],
  exampleTitles: {
    "description-list-order": "The facts of an order",
    "description-list-two-columns": "A customer on a card",
    "description-list-receipt": "Amounts with a total",
    "description-list-table": "In a table",
    "description-list-with-actions": "Values to copy and change",
  },
  notes: [
    {
      id: "parts",
      title: "Data or parts",
      text: "`items` is the short way. For several values under one term, or classes on one pair, put `DescriptionItem`s in the list, each with a `DescriptionTerm` and its `DescriptionValue`s straight inside. All of them work in a server component.",
      code: "<DescriptionList>\n  <DescriptionItem>\n    <DescriptionTerm>Phone numbers</DescriptionTerm>\n    <DescriptionValue>+44 20 7946 0182</DescriptionValue>\n    <DescriptionValue>+44 20 7946 0417</DescriptionValue>\n  </DescriptionItem>\n</DescriptionList>",
    },
    {
      id: "width",
      title: "Its own width counts",
      text: "The list looks at the room it has and not at the window. In a drawer of less than 24rem `side` and `table` put each value under its term. Columns appear where each pair keeps 14rem, or 20rem beside its term, and are read row by row. The list takes the whole width of its place: give it a `max-w-…` class for less.",
    },
    {
      id: "missing",
      title: "What is missing",
      text: "Pass the value as it comes from your data. `0` is shown; `null`, `undefined`, `true`, `false` and a blank text show a dash, which screen readers read as No value. React draws nothing for `false`, so write yes and no yourself.",
      code: '{ term: "Newsletter", value: customer.newsletter ? "Yes" : "No" }',
    },
  ],
  props: [
    { component: "DescriptionList", rows: listProps, inherits: partsNote },
    { component: "DescriptionListItem", rows: itemFields },
    { component: "DescriptionItem", rows: pairProps },
    { component: "DescriptionTerm", rows: termProps },
    { component: "DescriptionValue", rows: valueProps },
  ],
  variants: {
    axes: {
      layout: ["stacked", "side", "between", "table", "inline"],
      columns: ["1", "2", "3", "auto"],
      size: ["sm", "md", "lg"],
      lines: ["off", "on"],
    },
    except: [
      {
        when: { layout: ["between", "inline"], columns: ["2", "3", "auto"] },
        why: "These layouts have no columns.",
      },
      {
        when: { layout: ["inline"], lines: ["on"] },
        why: "Pairs in one line have none between them.",
      },
      { when: { layout: ["table"], lines: ["off"] }, why: "A table always has its lines." },
    ],
  },
  accessibility:
    "It is a dl whose pairs stand in divs, so screen readers read each term with its value. Name it with aria-labelledby from the heading above it, or with aria-label. A copy button is named after its term, Copy order number, and says when it has copied. A missing value is read as No value.",
  variables: [
    {
      name: "--glowyx-description-list-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the frame round a `table`.",
    },
    {
      name: "--glowyx-description-list-gap",
      default: "0.75rem",
      description: "The space between two entries without a line between them.",
    },
  ],
} as const satisfies Item;
