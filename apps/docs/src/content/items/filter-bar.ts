import type { FilterBarOwnProps, FilterChipOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const barRows: PropDocs<FilterBarOwnProps> = {
  fields: {
    type: "readonly QueryField[]",
    required: true,
    description:
      'What people can filter by: an id, a label and a kind, which is "text", "number", "date", "choice" or "boolean". A choice also has options.',
  },
  value: {
    type: "readonly QueryCondition[]",
    description:
      "The conditions, when you keep them yourself. Each has an id, a field, an operator and a value.",
  },
  defaultValue: {
    type: "readonly QueryCondition[]",
    default: "[]",
    description: "The conditions at the start, when you don't.",
  },
  onValueChange: {
    type: "(value: QueryCondition[], change: { reason, condition }) => void",
    description:
      "Runs with all conditions once one is whole, never for half of one. The reason is add, change, remove or clear. What is typed waits for Enter or a pause of 400 ms.",
  },
  pinned: {
    type: "readonly string[]",
    description: "The ids of fields that always show a chip, before the others and in this order.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the chips: 28 or 32 pixels.",
  },
  variant: {
    type: '"outline" | "soft"',
    default: '"outline"',
    description: "Chips with a line around them, or with a fill.",
  },
  overflow: {
    type: '"wrap" | "scroll"',
    default: '"wrap"',
    description: "Whether chips without room go on in the next line, or the row scrolls.",
  },
  addLabel: {
    type: "string",
    default: '"Filter"',
    description: "The button that adds a condition.",
  },
  clearLabel: {
    type: "string",
    default: '"Clear all"',
    description: "The button that removes all. It shows while there is a condition.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the conditions only. Pinned fields without one don't show then.",
  },
  disabled: { type: "boolean", default: "false", description: "Puts all of it out of use." },
  words: {
    type: "QueryWords",
    description: "The operators and sentences for another language, as queryToText takes them.",
  },
  labels: {
    type: "Partial<FilterBarLabels>",
    description:
      "The other words. filters, back, noMatch, operator, from, to, yes, no, broken and cleared are texts, several is a record by operator, the rest are functions.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of numbers, days and lists.",
  },
  children: {
    type: "ReactNode",
    description: "An arrangement of your own, of FilterChip, FilterAdd and FilterClear.",
  },
};

const chipRows: PropDocs<FilterChipOwnProps> = {
  condition: { type: "QueryCondition", description: "The condition it shows: one of the bar's." },
  field: {
    type: "string",
    description:
      "The id of a field that is always in sight. Without a condition, the chip shows only its name.",
  },
};

const buttonRows = (words: string): Record<"children" | "disabled" | "className", PropRow> => ({
  children: { type: "ReactNode", description: `What stands in it. Default: ${words} of the bar.` },
  disabled: { type: "boolean", default: "false", description: "Puts it out of use by itself." },
  className: classNameRow,
});
const buttonNote = {
  text: "Also takes every prop of",
  label: "Button",
  href: "/docs/components/button/",
};

export default {
  kind: "component",
  id: "filter-bar",
  title: "Filter Bar",
  description: "Conditions as chips above a list: add one, change its value, take it away.",
  category: "forms",
  keywords: [
    "filter chips",
    "active filters",
    "query",
    "conditions",
    "faceted search",
    "saved view",
    "issue filter",
    "table filter",
  ],
  imports: ["FilterBar"],
  usage:
    '<FilterBar\n  fields={[\n    { id: "name", label: "Name", kind: "text" },\n    { id: "total", label: "Total", kind: "number" },\n    {\n      id: "status",\n      label: "Status",\n      kind: "choice",\n      options: [\n        { value: "open", label: "Open" },\n        { value: "paid", label: "Paid" },\n      ],\n    },\n  ]}\n  defaultValue={[{ id: "1", field: "status", operator: "is", value: ["open"] }]}\n/>',
  examples: [
    "filter-bar-basic",
    "filter-bar-table",
    "filter-bar-pinned",
    "filter-bar-date",
    "filter-bar-address",
  ],
  exampleTitles: {
    "filter-bar-basic": "One field of each kind",
    "filter-bar-table": "Over a table",
    "filter-bar-pinned": "Fields that are always there",
    "filter-bar-date": "A field with its own editor",
    "filter-bar-address": "In the address of the page",
  },
  notes: [
    {
      id: "rows",
      title: "Filtering the rows",
      text: "The bar filters nothing by itself. `testQuery` answers for one record, here or on your server. It reads the property with the field's `id`, or what the field's `value` gives. A condition that isn't whole, or is about a field that is gone, lets every record through.",
      code: "const shown = orders.filter((order) => testQuery(filters, order, fields));",
    },
    {
      id: "operators",
      title: "Which operators a field has",
      text: "Each kind has its usual ones, such as “is more than” and “is between” for a number. Give a field `operators` to offer fewer, in your own order: the first is the one that a new condition begins with. With a single one there is nothing to choose, and the chip shows it as plain text. An operator of your own is an object with `value`, `label` and `needsValue`, and the field's `test` decides what it means.",
      code: 'const fields = [\n  { id: "total", label: "Total", kind: "number", operators: ["at-least", "between"] },\n  { id: "owner", label: "Owner", kind: "choice", options: people, operators: ["is"] },\n];',
    },
    {
      id: "several",
      title: "Several values",
      text: "A choice takes any number of ticks, which count as “or”. Two are named, “Open or Paid”. From three on the chip says “is any of” and their number, and its name for screen readers has them all. Set `multiple` on a field when a record itself has several options at once, as with tags. Its operators are then “include” and its like.",
    },
    {
      id: "editor",
      title: "An editor of your own",
      text: "Give a field an `editor`, a component that gets `value`, `onValueChange` and `close`. Its value can be any plain JSON. `describe` then says what follows the field's name in the chip, and `test` answers for a record.",
    },
    {
      id: "saved",
      title: "Addresses and saved views",
      text: "The conditions are plain JSON. For an address, `conditionsToSearch` writes them as a short text and `searchToConditions` reads it back, without the ids. A saved condition whose field, option or operator is gone stays in sight with a warning, so that people can take it away.",
    },
    {
      id: "data-table",
      title: "With Data Table",
      text: "`useDataTable` keeps its filters in the same shape. Give the bar `table.state.filters` and `table.setFilters`, and the columns the same `filter` as the fields here, or they ignore it.",
      code: "<FilterBar fields={fields} value={table.state.filters} onValueChange={table.setFilters} />",
    },
  ],
  props: [
    { component: "FilterBar", rows: barRows, inherits: renderNote("div") },
    { component: "FilterChip", rows: chipRows, inherits: renderNote("div") },
    { component: "FilterAdd", rows: buttonRows("addLabel"), inherits: buttonNote },
    { component: "FilterClear", rows: buttonRows("clearLabel"), inherits: buttonNote },
  ],
  variants: {
    axes: {
      variant: ["outline", "soft"],
      size: ["sm", "md"],
      overflow: ["wrap", "scroll"],
      state: [
        "several",
        "one filter",
        "empty",
        "pinned empty",
        "unknown field",
        "read-only",
        "disabled",
      ],
    },
    except: [
      {
        when: {
          overflow: ["scroll"],
          state: ["one filter", "empty", "pinned empty", "unknown field", "read-only", "disabled"],
        },
        why: "A row scrolls only with several filters.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes through the chips: the operator, the value and the cross of each.",
    },
    { keys: "Enter or Space", action: "Opens what is pressed, or ticks an option in the popup." },
    {
      keys: "Arrow keys",
      action: "Move through a list in the popup. Typing letters finds an entry.",
    },
    {
      keys: "Enter",
      action:
        "In a field, applies the value and closes the popup. In a range, goes on to the end that is still empty.",
    },
    {
      keys: "Escape",
      action: "Closes the popup and takes back what was typed. Ticks stay.",
    },
  ],
  accessibility:
    "The bar is a group called “Filters”, or what your aria-label says. Each chip is a group with its whole sentence as the name, such as “Status is Open or Paid”, and each button says what it does: “Change value: Open”, “Remove filter: Status”. What was added, changed or removed is spoken once the popup closes, with the number of filters. After a chip is removed, the focus is on the next one's cross, else on the button that adds.",
  motion: "The popup fades and grows in as every popup does. Chips come and go at once.",
  size: {
    limit: 7_000,
    why: "Chips, and one popup with fields, operators and an editor for each of the five kinds.",
  },
  variables: [
    {
      name: "--glowyx-filter-bar-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description:
        "The corner of a chip and of the button that adds one. Never more than half a chip's height.",
      part: ["filter-chip", "filter-add"],
    },
    {
      name: "--glowyx-filter-bar-gap",
      default: "0.5rem",
      description: "The space between two chips.",
      part: "filter-bar-row",
    },
  ],
} as const satisfies Item;
