import type { DoubleEntryWarningLabels, DoubleEntryWarningOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<DoubleEntryWarningOwnProps> = {
  matches: {
    type: "readonly DoubleEntry[]",
    description:
      "The entries that look like the one being typed: id, title, alike, and href, detail and sure.",
  },
  find: {
    type: "({ signal }) => Promise<readonly DoubleEntry[]>",
    description:
      "Looks for them, in place of matches. A late answer is dropped, and one that fails shows nothing.",
  },
  watch: {
    type: "string | number | null",
    description: 'What starts find again, after delay. With "" or null nothing is sought.',
  },
  delay: { type: "number", default: "400", description: "Milliseconds after the last change." },
  max: { type: "number", default: "3", description: "How many entries show." },
  onOpen: {
    type: "(entry, event) => void",
    description: "Opens an entry. With href it runs before the link.",
  },
  onDismiss: {
    type: "(ids: string[]) => void",
    description: "Called when somebody says that it is a new one.",
  },
  dismissed: { type: "readonly string[]", description: "The ids that are put aside." },
  defaultDismissed: {
    type: "readonly string[]",
    default: "[]",
    description: "The ids that are put aside at first.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The text and the padding." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the numbers.",
  },
  labels: {
    type: "Partial<DoubleEntryWarningLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const word = (description: string, value: string) => ({
  type: "string",
  default: value,
  description,
});

const labelRows: PropDocs<DoubleEntryWarningLabels> = {
  region: word("Names the region.", "Possible duplicates"),
  title: word("The heading.", "This may be here already"),
  sure: word("The heading when one is sure, read out too.", "This is here already"),
  more: {
    type: "(count: string) => string",
    default: "and 4 more",
    description: "Entries over max.",
  },
  dismiss: word("Puts the entries aside.", "It is a new one"),
  found: {
    type: "(count: number, text: string) => string",
    default: "2 entries look like this one",
    description: "Read out once for a set of matches.",
  },
};

export default {
  kind: "component",
  id: "double-entry-warning",
  title: "Double Entry Warning",
  description: "Shows entries that look like the one being typed, so nobody makes the same twice.",
  category: "feedback",
  keywords: ["duplicate detection", "similar records", "already exists", "deduplicate"],
  imports: ["DoubleEntryWarning"],
  usage:
    'export function NewContact() {\n  return (\n    <DoubleEntryWarning\n      matches={[{ id: "7", title: "Ana Silva", href: "/contacts/7", alike: ["same phone number"] }]}\n    />\n  );\n}',
  examples: [
    "double-entry-warning-basic",
    "double-entry-warning-open-the-old",
    "double-entry-warning-quiet",
  ],
  exampleTitles: {
    "double-entry-warning-basic": "While typing",
    "double-entry-warning-open-the-old": "Surely the same",
    "double-entry-warning-quiet": "Put aside",
  },
  notes: [
    {
      id: "compare",
      title: "What your app does",
      text: "It compares nothing itself: your server says what is alike. Put it below the field, so that the field stays where it is. It never stops saving: if a double entry must not happen, your server has to refuse it.",
    },
  ],
  props: [
    { component: "DoubleEntryWarning", rows: ownProps, inherits: renderNote("div") },
    { component: "labels", rows: labelRows },
  ],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Moves to the entries and to the button." },
    { keys: "Enter", action: "Opens an entry, or says that it is a new one." },
  ],
  accessibility:
    'A region named "Possible duplicates". That there are matches is read out once for each set of them, not for each key. When the notice is put aside, the focus returns to the field before it.',
} as const satisfies Item;
