import type { ContactLogOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<ContactLogOwnProps> = {
  kinds: {
    type: "{ id, label, icon?, outcomes? }[]",
    description:
      "Required. The kinds of contact. An outcome with `wantsNext` asks for a next step.",
  },
  people: {
    type: "PickerPerson[]",
    description: "The people offered first, such as those of the customer.",
  },
  load: {
    type: "(request) => Promise<{ items, cursor? }>",
    description: "Searches all people. Without it the search looks among `people`.",
  },
  value: {
    type: "ContactLogValue",
    description: "What is being written: a ContactEntry that may be without `at`.",
  },
  defaultValue: { type: "ContactLogValue", description: "What it starts with." },
  onValueChange: { type: "(value) => void", description: "Called with each change." },
  onSave: {
    type: "(entry: ContactEntry) => unknown",
    description:
      "Required. Saves it. A promise keeps the button busy and stands a second press; a refusal keeps everything and is said.",
  },
  draftKey: {
    type: "string",
    description:
      "Where what is written is kept in the browser until it is saved. Put the customer's id into it.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The fields and the button." },
  disabled: { type: "boolean", default: "false", description: "Takes all of it out of use." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For dates and names. Without it the reader's own.",
  },
  timeZone: { type: "string", description: "The zone the time is typed in." },
  now: {
    type: "string | number | Date",
    description: "The server's time, for its HTML. A save asks the clock.",
  },
  labels: { type: "Partial<ContactLogLabels>", description: "The words." },
};

export default {
  kind: "component",
  id: "contact-log",
  title: "Contact Log",
  description:
    "Writes down a call, visit or mail in seconds: with whom, the outcome, what is next.",
  category: "forms",
  keywords: ["log a call", "activity entry", "call notes", "visit report", "crm note"],
  imports: ["ContactLog"],
  usage:
    '<ContactLog\n  kinds={[{ id: "call", label: "Call" }]}\n  onSave={(entry) => save(entry)}\n/>',
  examples: ["contact-log-basic", "contact-log-call", "contact-log-next-step"],
  exampleTitles: {
    "contact-log-call": "A call with its outcomes",
    "contact-log-next-step": "A next step that is needed",
  },
  notes: [
    {
      id: "list",
      title: "Not the list of what was done",
      text: "Show what was saved with Activity Feed.",
    },
    {
      id: "time",
      title: "When",
      text: "Left empty, the time is that of saving. A time that was typed is read in `timeZone`.",
    },
    {
      id: "draft",
      title: "Drafts are on this device",
      text: "A draft holds names and notes about a customer. Give each customer a `draftKey` of their own, and clear drafts with `clearDraft` when somebody signs out.",
    },
  ],
  props: [{ component: "ContactLog", rows: ownProps, inherits: renderNote("form") }],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  keyboard: [
    { keys: "Ctrl or Cmd + Enter", action: "Saves, from any field." },
    { keys: "Enter in the note", action: "A new line." },
    { keys: "Arrow keys", action: "Changes the kind." },
  ],
  accessibility:
    "A form with the kind as a radio group and the outcomes as chips that can be taken off again. The button's description says the shortcut. What was saved is said, as in Call with Ana saved, and the focus goes to the kind. A needed next step that is missing is said, written out, and takes the focus. A refusal is said once and keeps everything.",
} as const satisfies Item;
