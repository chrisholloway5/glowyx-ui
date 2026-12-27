import type { DryRunLabels, DryRunOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<DryRunOwnProps> = {
  plan: {
    type: "DryRunPlan | null",
    description:
      "What would happen: counts, items, and more when there are records left to load. null while there is none. Required.",
  },
  status: {
    type: '"planning" | "ready" | "outdated" | "error"',
    default: '"ready"',
    description: "Whether it is being worked out, ready, out of date or failed.",
  },
  stopAt: {
    type: "{ remove?: number; change?: number; share?: number }",
    description:
      "At these numbers, or at this share of total touched, it holds until the number is typed.",
  },
  total: { type: "number", description: "How many records there are, for stopAt.share." },
  expected: {
    type: "number",
    description: "How many records one expected to be touched. More than that holds it.",
  },
  onRun: {
    type: "() => unknown",
    description:
      "Runs it. A promise makes the button load; a rejection is shown, and it can be tried again. Required.",
  },
  onPlanAgain: { type: "() => unknown", description: "Works the plan out again." },
  onLoadMore: { type: "() => unknown", description: "Loads more records, when plan.more." },
  runLabel: {
    type: "string",
    description: 'The button that runs it, such as "Import 352 customers". Required.',
  },
  title: { type: "ReactNode", description: "A heading." },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the heading.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The space inside." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the numbers, also of the one to type.",
  },
  labels: {
    type: "Partial<DryRunLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const labelRows: PropDocs<DryRunLabels> = {
  summary: {
    type: "(parts) => string",
    default: "Adds 12, changes 340, removes 3",
    description: "The counts as one sentence. The numbers come formatted.",
  },
  kind: {
    type: "(kind) => string",
    default: "Add, Change, Remove, Leave out",
    description: "The word on a row and a chip.",
  },
  all: { type: "string", default: "All", description: "The chip that shows everything." },
  filter: { type: "string", default: "Show", description: "Names the chips." },
  list: { type: "string", default: "Planned changes", description: "Names the list." },
  untouched: {
    type: "string",
    default: "Nothing has been changed yet",
    description: "Shown in every state before the run.",
  },
  running: { type: "string", default: "Under way", description: "While it runs." },
  planning: {
    type: "string",
    default: "Working out what would happen",
    description: "While it is being worked out.",
  },
  nothing: {
    type: "string",
    default: "Nothing to do: no record would change",
    description: "When there is nothing to run.",
  },
  outdated: {
    type: "string",
    default: "The data changed meanwhile",
    description: "Over an outdated plan.",
  },
  error: {
    type: "string",
    default: "What would happen couldn’t be worked out",
    description: "When it failed.",
  },
  planAgain: {
    type: "string",
    default: "Work it out again",
    description: "The button after that.",
  },
  more: { type: "string", default: "Show more", description: "Loads more records." },
  listed: {
    type: "(listed: string, count: string) => string",
    default: "Lists 100 of 340",
    description: "Under a list that doesn't hold all that the counts name.",
  },
  held: { type: "string", default: "More than expected", description: "Over the reason." },
  overRemove: {
    type: "(count: string, limit: string, value: number) => string",
    default: "Removes 3 records, and 3 is the limit",
    description: "Why it holds. value is the count as a number.",
  },
  overChange: {
    type: "(count: string, limit: string, value: number) => string",
    default: "Changes 340 records, and 300 is the limit",
    description: "Why it holds.",
  },
  overShare: {
    type: "(count: string, total: string, value: number) => string",
    default: "Touches 355 of 400 records",
    description: "Why it holds.",
  },
  overExpected: {
    type: "(count: string, expected: string, value: number) => string",
    default: "Touches 355 records, and 350 were expected",
    description: "Why it holds.",
  },
  type: {
    type: "(count: string) => string",
    default: "Type 3 to go on",
    description: "Names the field.",
  },
  missing: {
    type: "(count: string) => string",
    default: "Type 3 in the field to go on",
    description: "Said when the button is pressed without the number.",
  },
  ran: { type: "string", default: "Started", description: "Once onRun has gone well." },
  failed: {
    type: "string",
    default: "That didn’t work. Try again.",
    description: "When a handler fails without a message.",
  },
};

export default {
  kind: "component",
  id: "dry-run",
  title: "Dry Run",
  description: "What an action would add, change and remove, and a stop when that is too much.",
  category: "feedback",
  keywords: ["preview", "import preview", "bulk action", "what would change", "confirm import"],
  imports: ["DryRun"],
  usage:
    'export function ImportPreview() {\n  return (\n    <DryRun\n      plan={{\n        counts: { add: 1, change: 0, remove: 0, skip: 0 },\n        items: [{ id: "1", kind: "add", title: "Nora Haddad" }],\n      }}\n      runLabel="Import 1 customer"\n      onRun={() => {}}\n    />\n  );\n}',
  clientUsage: true,
  examples: ["dry-run-basic", "dry-run-large", "dry-run-refused"],
  exampleTitles: {
    "dry-run-basic": "Before an import",
    "dry-run-large": "Ten thousand records",
    "dry-run-refused": "Held, and refused",
  },
  notes: [
    {
      id: "server",
      title: "What your app does",
      text: "Your server works out the plan, without changing anything, and sends the counts and the records. When the data changes before the run, set `status` to `outdated`. Check the same limits on the server: the number typed in guards against haste, not against somebody who calls your server.",
    },
  ],
  props: [
    { component: "DryRun", rows: ownProps, inherits: renderNote("div") },
    { component: "labels", rows: labelRows },
  ],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the chips, the records with links, the field and the button.",
    },
    { keys: "Arrow keys", action: "Choose a chip." },
    { keys: "Enter", action: "In the field, does what the button does." },
  ],
  accessibility:
    "The counts are one sentence, the chips are radio buttons, and each record says its kind in words. The button is never disabled: pressed without the number, it says what is missing and moves the focus to the field. A new result is read out once. When what had the focus goes, the focus moves to the line that says how things stand, or to the button that works the plan out again, and never to the one that runs it.",
} as const satisfies Item;
