import type { BulkResultLabels, BulkResultOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<BulkResultOwnProps> = {
  outcomes: {
    type: "readonly BulkOutcome[]",
    description:
      "What became of each record: id, title, status, and for the others cause, causeId, hint and href. Required.",
  },
  counts: {
    type: "{ done: number; skipped: number; failed: number }",
    default: "counted",
    description: "How many there are of each, when outcomes lists only those that need a look.",
  },
  verb: {
    type: "{ done: string; failed: string }",
    description: 'The verbs of the action, such as "changed" and "couldn’t be changed". Required.',
  },
  onRetry: {
    type: "(ids: string[]) => unknown",
    description:
      "Tries one group again. A promise makes its button load, and a rejection is shown.",
  },
  retrying: {
    type: "readonly string[]",
    default: "[]",
    description: "The ids that are being tried again. Only their groups wait.",
  },
  fileName: { type: "string", default: '"result.csv"', description: "The name of the saved file." },
  onClose: { type: "() => void", description: "Shows a Close button." },
  children: { type: "ReactNode", description: "More actions, beside the list's." },
  autoFocus: {
    type: "boolean",
    default: "false",
    description: "Takes the focus when it appears, as when it replaces a form.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the heading.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The space inside." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the numbers.",
  },
  labels: {
    type: "Partial<BulkResultLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const labelRows: PropDocs<BulkResultLabels> = {
  summary: {
    type: "(text, values, verb) => string",
    default: "337 changed, 4 left out, 12 couldn’t be changed",
    description: "The heading.",
  },
  group: {
    type: "(cause, count, text) => string",
    default: "Address missing, 9 records",
    description: "The head of a group.",
  },
  noCause: { type: "string", default: "No reason given", description: "Failures without a cause." },
  skipped: { type: "string", default: "Left out", description: "The group of those left out." },
  retry: {
    type: "(count, text) => string",
    default: "Try these 9 again",
    description: "The button of a group.",
  },
  retrying: { type: "string", default: "Trying again", description: "Names the bar." },
  again: {
    type: "(done: string, failed: string, values) => string",
    default: "7 more done, 2 still failed",
    description: "Read out after a retry. values holds the two as numbers.",
  },
  copy: { type: "string", default: "Copy the list", description: "Copies the list." },
  copied: { type: "string", default: "Copied", description: "Once it is copied." },
  notCopied: { type: "string", default: "Not copied", description: "When it couldn’t be copied." },
  save: { type: "string", default: "Save as a file", description: "Saves the list." },
  close: { type: "string", default: "Close", description: "With onClose." },
  columns: {
    type: "{ name, result, cause }",
    default: "Name, Result, Reason",
    description: "The first line of the file.",
  },
  status: {
    type: "{ done, skipped, failed }",
    default: "Done, Left out, Failed",
    description: "The words of the result column.",
  },
  failed: {
    type: "string",
    default: "That didn’t work. Try again.",
    description: "When a retry fails without a message.",
  },
};

export default {
  kind: "component",
  id: "bulk-result",
  title: "Bulk Result",
  description: "What came of an action on many records, with another try for those that failed.",
  category: "feedback",
  keywords: ["bulk action result", "import result", "partial failure", "retry failed", "errors"],
  imports: ["BulkResult"],
  usage:
    'export function ImportResult() {\n  return (\n    <BulkResult\n      outcomes={[{ id: "1", title: "Nora Haddad", status: "done" }]}\n      verb={{ done: "imported", failed: "couldn’t be imported" }}\n    />\n  );\n}',
  examples: ["bulk-result-basic", "bulk-result-all-well", "bulk-result-many-causes"],
  exampleTitles: {
    "bulk-result-basic": "Some failed",
    "bulk-result-all-well": "All well",
    "bulk-result-many-causes": "Several causes",
  },
  notes: [
    {
      id: "retry",
      title: "Trying again",
      text: "`onRetry` gets the ids of one group. Your app tries them and passes the new `outcomes`: a record that fails for another reason moves to that group. There is no undo, and no bar for the job as a whole: use a Task Tray while it runs. The result of another action is another Bulk Result: give each a `key`.",
    },
  ],
  props: [
    { component: "BulkResult", rows: ownProps, inherits: renderNote("div") },
    { component: "labels", rows: labelRows },
  ],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Moves to the heads of the groups and the buttons." },
    { keys: "Enter or Space", action: "Opens or closes a group, or presses a button." },
  ],
  accessibility:
    "A section named by its heading, which says the result. Each cause is a disclosure with the number of its records in its name. After a retry it says how many more are done. When what had the focus is gone, the focus goes to the head of its group, to the next one, or with none left to the heading.",
} as const satisfies Item;
