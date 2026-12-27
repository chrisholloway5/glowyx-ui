import type { DeletionCheckLabels, DeletionCheckOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<DeletionCheckOwnProps> = {
  check: {
    type: "(signal: AbortSignal) => Promise<DeletionReport>",
    description:
      "Looks for blockers, links and allowedFrom, each time the dialog opens and for another thing in it. Closing aborts the signal. Required.",
  },
  thing: {
    type: "{ name: string; kind: string }",
    description: "What is to be deleted. Required.",
  },
  open: { type: "boolean", description: "Whether it is open." },
  defaultOpen: { type: "boolean", default: "false", description: "Whether it starts open." },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
  children: { type: "ReactElement", description: "What opens it, such as a Button." },
  movePicker: {
    type: "(kind, onChoose) => ReactNode",
    description:
      'A control that chooses where a kind goes, and calls onChoose with its id or null. Without it "move" isn’t offered.',
  },
  onDelete: {
    type: "(ways) => unknown",
    description:
      "Deletes it, with the way chosen for each kind and the target of a move. A promise keeps the dialog; a rejection is shown. Required.",
  },
  onArchive: { type: "() => unknown", description: "Offered when it can't be deleted." },
  confirmText: { type: "string", description: "People have to type this before it is deleted." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of dates and numbers.",
  },
  timeZone: { type: "string", default: "the visitor's", description: "The time zone of dates." },
  now: {
    type: "Date | number",
    default: "the reader's clock",
    description: "The time now, which says whether allowedFrom has come.",
  },
  labels: {
    type: "Partial<DeletionCheckLabels>",
    description: "Its words, for another language. See the table below.",
  },
};

const word = (description: string, value: string) => ({
  type: "string",
  default: value,
  description,
});
const sentence = (type: string, value: string, description: string) => ({
  type,
  default: value,
  description,
});

const labelRows: PropDocs<DeletionCheckLabels> = {
  title: sentence("(name, kind) => ReactNode", "Delete Nordwind?", "Names the dialog."),
  looking: word("While it looks.", "Looking for what belongs to it"),
  clear: sentence(
    "(kind) => string",
    "Nothing else hangs on this customer.",
    "With nothing that hangs on it.",
  ),
  links: word("Over what hangs on it.", "What belongs to it"),
  count: sentence("(count, label) => string", "12 invoices", "The head of a kind."),
  way: sentence("(way) => string", "Delete along, Move to another, Keep", "The choices."),
  examples: word("Opens the names.", "Show examples"),
  more: sentence("(count) => string", "and 231 more", "After the examples."),
  blocked: word("Over the reasons.", "It can’t be deleted yet"),
  until: sentence("(date) => string", "Until 3 May 2031", "Under a blocker."),
  from: sentence("(date) => string", "It may be deleted from 3 May 2031", "Before the day."),
  archive: word("The button for onArchive.", "Archive instead"),
  lookFailed: word("When check fails.", "Couldn’t look for what belongs to it"),
  retry: word("Looks again.", "Try again"),
  choose: sentence(
    "(label) => string",
    "Choose what happens to the invoices",
    "A kind without a choice.",
  ),
  target: sentence("(label) => string", "Choose where the invoices go", "A move without a target."),
  type: sentence("(text) => string", "Type Nordwind to confirm", "Names the field."),
  mismatch: sentence("(text) => string", "This doesn’t match Nordwind", "When it differs."),
  delete: word("The button.", "Delete"),
  cancel: word("The other button.", "Cancel"),
  failed: word("When a handler fails without a message.", "That didn’t work. Try again."),
};

export default {
  kind: "component",
  id: "deletion-check",
  title: "Deletion Check",
  description: "Shows before deleting what hangs on a thing, what is in the way, and from when.",
  category: "overlays",
  keywords: ["delete dialog", "dependencies", "safe delete", "retention", "cascade delete"],
  imports: ["Button", "DeletionCheck"],
  usage:
    'export function DeleteCustomer() {\n  return (\n    <DeletionCheck\n      thing={{ name: "Nordwind", kind: "customer" }}\n      check={async () => ({ blockers: [], links: [] })}\n      onDelete={() => {}}\n    >\n      <Button>Delete customer</Button>\n    </DeletionCheck>\n  );\n}',
  clientUsage: true,
  examples: [
    "deletion-check-basic",
    "deletion-check-blocked",
    "deletion-check-move",
    "deletion-check-later",
  ],
  exampleTitles: {
    "deletion-check-basic": "Nothing hangs on it",
    "deletion-check-blocked": "Something is in the way",
    "deletion-check-move": "Move what depends on it",
    "deletion-check-later": "Only from a later day",
  },
  notes: [
    {
      id: "server",
      title: "What your app does",
      text: "`check` asks your server what hangs on the thing and what forbids deleting it. Check the same again when it deletes: things change meanwhile. For a plain question, use a Confirm.",
    },
    {
      id: "answer",
      title: "What check answers",
      text: '`until` and `allowedFrom` take a day, such as `"2031-05-03"`, or a moment. A day begins in the zone of `timeZone`; one that can’t be read holds the thing back. A kind of which no way is offered, such as one that can only be moved without a `movePicker`, stands in the way too.',
    },
  ],
  picture: { press: "Delete customer" },
  props: [
    {
      component: "DeletionCheck",
      rows: {
        ...ownProps,
        container: containerRow("the dialog"),
      },
      inherits: {
        text: "Its className, ref and other props go to the dialog. For those, see Popup in",
        label: "Base UI Alert Dialog",
        href: baseUi("alert-dialog"),
      },
    },
    { component: "labels", rows: labelRows },
  ],
  variants: null,
  keyboard: [
    { keys: "Tab", action: "Moves between the choices, the field and the buttons." },
    { keys: "Arrow keys", action: "Chooses what happens to a kind." },
    { keys: "Escape", action: "Closes it, as Cancel does. Not while it deletes." },
  ],
  accessibility:
    "An alert dialog named after the thing. The focus starts on Cancel. That it looks is read with the dialog, and what it found is said once. Each kind is a group of radio buttons. Pressed with a choice missing, Delete says what and moves the focus there. Blocked, there is no Delete button at all.",
} as const satisfies Item;
