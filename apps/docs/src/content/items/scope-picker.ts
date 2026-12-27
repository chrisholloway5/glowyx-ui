import type { ScopePickerLabels, ScopePickerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows0: PropDocs<ScopePickerOwnProps<unknown>> = {
  nodes: { type: "Node[]", description: "The units at the top. Required." },
  getId: { type: "(node) => string", description: "The id of a unit. Required." },
  getLabel: { type: "(node) => string", description: "Its name. Required." },
  getChildren: {
    type: "(node) => Node[] | undefined",
    description: "The units below it. Required.",
  },
  loadChildren: {
    type: "(node) => Promise<Node[]>",
    description: "Fetches them when the unit is first opened.",
  },
  value: {
    type: "Scope",
    description: "What is chosen: include and except, each a list of { id, below }.",
  },
  defaultValue: { type: "Scope", description: "What is chosen at first." },
  onValueChange: { type: "(scope) => void", description: "Called with the new scope." },
  count: {
    type: "(scope, signal) => number | Promise<number>",
    description: "How many people the scope reaches.",
  },
  countLabel: {
    type: "(count) => string",
    default: '"214 people"',
    description: "The words around the count.",
  },
  everyoneLabel: {
    type: "string",
    default: '"The whole company"',
    description: "Said when every unit is chosen, with all below.",
  },
  variant: {
    type: '"field" | "inline"',
    default: '"field"',
    description: "A button that opens the units, or the units in the page.",
  },
  name: {
    type: "string",
    description: "Posts the scope as JSON with a form, and nothing without a unit.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The space and the letters." },
  required: { type: "boolean", description: "The form needs a choice." },
  disabled: { type: "boolean", description: "Nothing can be changed or posted." },
  readOnly: { type: "boolean", description: "It can be looked at and is posted." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the count.",
  },
  labels: {
    type: "Partial<ScopePickerLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const rows1: PropDocs<ScopePickerLabels> = {
  sentence: {
    type: "(include, except, count) => string",
    default: "Sales and all below, except Porto: 12 people",
    description: "What is chosen.",
  },
  below: {
    type: "(name) => string",
    default: "all below Sales",
    description: "A unit that is in without what is below it, in a larger one that is in.",
  },
  none: { type: "string", default: "No unit chosen", description: "When nothing is chosen." },
  unknown: {
    type: "string",
    default: "Unknown unit",
    description: "For an id that is not in the units.",
  },
  expand: {
    type: "(name) => string",
    default: "Show the units below Sales",
    description: "Opens a unit.",
  },
  more: { type: "(name) => string", default: "More for Sales", description: "Opens its menu." },
  only: { type: "string", default: "Only this one", description: "In the menu." },
  all: { type: "string", default: "This and all below", description: "In the menu." },
  takeOut: { type: "string", default: "Take out", description: "In the menu." },
  loading: { type: "string", default: "Loading", description: "While units are fetched." },
  retry: {
    type: "string",
    default: "Couldn’t load the units. Try again",
    description: "The button after that failed. It is read out too.",
  },
};

export default {
  kind: "component",
  id: "scope-picker",
  title: "Scope Picker",
  description: "Choose parts of an organisation, with or without what is below, and except some.",
  category: "forms",
  keywords: ["org tree", "audience", "departments", "permission scope", "who is included"],
  imports: ["ScopePicker"],
  usage:
    'export function Audience() {\n  const units = [{ id: "sales", name: "Sales" }];\n  return (\n    <ScopePicker\n      nodes={units}\n      getId={(unit) => unit.id}\n      getLabel={(unit) => unit.name}\n      getChildren={() => undefined}\n    />\n  );\n}',
  clientUsage: true,
  examples: ["scope-picker-basic", "scope-picker-except", "scope-picker-how-many"],
  exampleTitles: {
    "scope-picker-basic": "In a field",
    "scope-picker-except": "All but some",
    "scope-picker-how-many": "With a count",
  },
  notes: [
    {
      id: "data",
      title: "What your app keeps",
      text: "The value names the units chosen and left out, not every unit below them, so a unit added later is covered. `inScope` tells whether a path of ids is in a scope. Check the same on your server.",
    },
  ],
  props: [
    { component: "ScopePicker", rows: rows0, inherits: renderNote("div") },
    { component: "labels", rows: rows1 },
  ],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Moves through the boxes and buttons." },
    { keys: "Space", action: "Ticks a unit." },
    { keys: "Shift + F10 or the menu key", action: "Opens the menu of a unit." },
  ],
  accessibility:
    "Nested lists with a check box for each unit, mixed when only part below is chosen. What is chosen is written as one sentence.",
} as const satisfies Item;
