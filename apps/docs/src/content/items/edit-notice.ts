import type {
  EditConflictDialogProps,
  EditConflictField,
  EditNoticeOwnProps,
  EditNoticeProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, classNameRow, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const noticeRows: PropDocs<EditNoticeOwnProps & Pick<EditNoticeProps, "render" | "className">> = {
  status: {
    type: '"viewing" | "editing" | "locked" | "changed" | "deleted" | null',
    description:
      "Required. What is going on. null shows nothing. A change is drawn once it has lasted for a second, locked and deleted at once.",
  },
  people: {
    type: "{ id: string; name: string; src?: string }[]",
    description: "Who it is. Without a picture in src it shows their initials.",
  },
  since: {
    type: "string | number | Date | null",
    description: "Since when they are there, or when they saved.",
  },
  variant: {
    type: '"inline" | "bar"',
    default: '"inline"',
    description: "bar goes across the width of what it stands in.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The text's size and the room around it.",
  },
  onRequest: {
    type: "() => void | Promise<unknown>",
    description: "With locked: asks the person for it. The button says so afterwards.",
  },
  onTakeOver: {
    type: "() => void | Promise<unknown>",
    description: "With locked: takes it over. The notice asks first.",
  },
  onReload: {
    type: "() => void | Promise<unknown>",
    description: "With changed: puts the new version in place of what is on the page.",
  },
  onCompare: {
    type: "() => void | Promise<unknown>",
    description: "With changed: shows the two versions, as in EditConflictDialog.",
  },
  onKeep: {
    type: "() => void | Promise<unknown>",
    description: "With changed: goes on with one's own.",
  },
  onCopy: {
    type: "() => void | Promise<unknown>",
    description: "With deleted: copies what one had written.",
  },
  labels: {
    type: "Partial<EditNoticeLabels>",
    description: "Its words, for another language. The sentences are functions of the names.",
  },
  locale: { type: "Intl.LocalesArgument", description: "The language of the time." },
  now: {
    type: "string | number | Date",
    description: "The time on the server, so that its HTML says how long ago already.",
  },
  className: classNameRow,
  render: renderRow,
};

const dialogRows: PropDocs<EditConflictDialogProps> = {
  fields: {
    type: "EditConflictField[]",
    description:
      "Required. Every field of the record. Only those that both changed are asked about.",
  },
  onResolve: {
    type: "(values: Record<string, unknown>) => void | Promise<unknown>",
    description:
      "Saves. Called with a value for every field, by its name. With a promise the dialog stays until that settles, and says the error's message if it rejects.",
  },
  theirName: { type: "string", description: "Whose the newer version is." },
  value: {
    type: 'Record<string, "mine" | "theirs">',
    description: "Which side was chosen for each field, by its name, when you hold that yourself.",
  },
  defaultValue: {
    type: 'Record<string, "mine" | "theirs">',
    description: "What is chosen at first. Nothing is, by default.",
  },
  onValueChange: {
    type: '(value: Record<string, "mine" | "theirs">) => void',
    description: "Called with all choices when one is made.",
  },
  open: { type: "boolean", description: "Whether it is open, when you hold that yourself." },
  defaultOpen: { type: "boolean", default: "false", description: "Whether it begins open." },
  onOpenChange: {
    type: "(open: boolean, details: object) => void",
    description: "Called when it opens or closes.",
  },
  onOpenChangeComplete: {
    type: "(open: boolean) => void",
    description: "Called once it has faded in or out.",
  },
  labels: { type: "Partial<EditConflictLabels>", description: "Its words, for another language." },
  children: {
    type: "ReactElement",
    description: "What opens it, such as a Button. Leave it out when you control open.",
  },
  className: { type: "string", description: "Classes of the dialog's box." },
};

const fieldRows: PropDocs<EditConflictField> = {
  name: { type: "string", description: "Required. The field's name in value and in onResolve." },
  label: { type: "string", description: "Required. What people call it." },
  base: { type: "unknown", description: "Required. What it was when one began." },
  mine: { type: "unknown", description: "Required. What one has made of it." },
  theirs: { type: "unknown", description: "Required. What is on the server now." },
  render: {
    type: "(value: unknown) => ReactNode",
    description: "Draws a value that is more than a text or a number.",
  },
};

export default {
  kind: "component",
  id: "edit-notice",
  title: "Edit Notice",
  description: "Says that someone else is editing, or has changed what you are working on.",
  category: "feedback",
  keywords: [
    "conflict",
    "collaboration",
    "record lock",
    "merge",
    "presence",
    "stale data",
    "concurrent editing",
  ],
  imports: ["EditNotice"],
  usage:
    '<EditNotice\n  status="editing"\n  people={[{ id: "ana", name: "Ana Silva" }]}\n  since="2026-12-24T10:40:00Z"\n/>',
  examples: [
    "edit-notice-changed",
    "edit-notice-viewing",
    "edit-notice-locked",
    "edit-notice-conflict",
  ],
  picture: { example: "edit-notice-locked" },
  exampleTitles: {
    "edit-notice-changed": "A newer version while you type",
    "edit-notice-viewing": "Who else is here",
    "edit-notice-locked": "Ask for it, or take it over",
    "edit-notice-conflict": "Choose field by field",
  },
  notes: [
    {
      id: "what-the-app-does",
      title: "What your app does",
      text: "The notice has no connection to anything. Your app knows who is there and what is on the server, and passes that on as `status`, `people` and `since`. Render it always, with `null` while there is nothing to say: then a screen reader hears of each change. With `locked`, make the fields read-only yourself.",
    },
    {
      id: "which-actions",
      title: "Which buttons it shows",
      text: "Only those whose handler you pass. `locked` has `onRequest` and `onTakeOver`, `changed` has `onReload`, `onCompare` and `onKeep`, and `deleted` has `onCopy`. A handler that returns a promise makes its button load, and an error's message is shown in the notice.",
    },
    {
      id: "the-dialog",
      title: "How the dialog decides",
      text: "It needs three versions of each field: what it was when the person began, theirs, and the one on the server. What only one of the two changed is taken over without a question and counted in a line. What both changed to the same is no conflict either. For the rest nothing is chosen beforehand, and Save says what is missing.",
      code: 'const fields = [\n  { name: "title", label: "Title", base: "Plan", mine: "Summer plan", theirs: "Plan 2027" },\n];\n\n<EditConflictDialog\n  open={open}\n  onOpenChange={setOpen}\n  fields={fields}\n  theirName="Ana"\n  onResolve={(values) => save(values)}\n/>',
    },
  ],
  props: [
    {
      component: "EditNotice",
      rows: noticeRows,
      inherits: {
        text: "The ref and any other attribute go to the notice. See",
        label: "the div element",
        href: "https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/div",
      },
    },
    {
      component: "EditConflictDialog",
      rows: dialogRows,
      inherits: {
        text: "The four props of its opening are those of",
        label: "Base UI Dialog's Root",
        href: baseUi("dialog"),
      },
    },
    { component: "EditConflictField", rows: fieldRows },
  ],
  variants: {
    axes: {
      status: ["viewing", "editing", "locked", "changed", "deleted"],
      variant: ["inline", "bar"],
      size: ["sm", "md"],
    },
  },
  size: {
    limit: 5000,
    why: "One file holds the notice with its five kinds and the dialog that settles what it warns of.",
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the notice's buttons, and in the dialog from field to field.",
    },
    { keys: "Arrow keys", action: "In the dialog, choose between the two values of a field." },
    { keys: "Escape", action: "Closes the dialog, but not while it saves." },
  ],
  accessibility:
    "Each change is read once, politely, and locked and deleted at once, also while a dialog is open. The notice never takes the focus. When the button that has it goes, the focus stays in the notice. In the dialog each field is a group of two radio buttons named by its label, each read with its value. Save says which choices are missing and goes to the first.",
  motion: "None of its own. The dialog fades in, and with reduced motion it is simply there.",
  variables: [
    {
      name: "--glowyx-edit-notice-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of one that stands in a line.",
    },
  ],
} as const satisfies Item;
