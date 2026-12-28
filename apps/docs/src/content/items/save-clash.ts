import type { ClashField, SaveClashOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, classNameRow, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<SaveClashOwnProps & { className?: string; render?: unknown }> = {
  fields: { type: "ClashField[]", description: "Required. Every field, in three states." },
  their: {
    type: "{ name: string; at?: string | number | Date }",
    description: "Required. Who saved the other version, and when.",
  },
  onResolve: {
    type: "(values: Record<string, unknown>) => void | Promise<unknown>",
    description: "Required. Saves a value for every field. A rejected promise is shown.",
  },
  value: {
    type: 'Record<string, { side: "mine" | "theirs" | "base" | "own"; value: unknown }>',
    description: "The choices, when you hold them yourself.",
  },
  defaultValue: { type: "the same", description: "The choices at first. None, by default." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with all choices when one is made.",
  },
  onCancel: {
    type: "() => void",
    description: "Without it there is no Cancel and no Let my changes go.",
  },
  deleted: {
    type: "boolean",
    default: "false",
    description: "Their side deleted the record: keep mine as new, or let go.",
  },
  children: { type: "ReactNode", description: "More actions beside Save." },
  headingLevel: { type: "1 | 2 | 3 | 4 | 5 | 6", default: "2", description: "Of its heading." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of dates, numbers and lists.",
  },
  timeZone: { type: "string", description: "Whose day a date is." },
  now: { type: "string | number | Date", description: "The time on the server." },
  labels: { type: "Partial<SaveClashLabels>", description: "Its words, for another language." },
  className: classNameRow,
  render: renderRow,
};

const fieldRows: PropDocs<ClashField> = {
  name: { type: "string", description: "Required. The field's name." },
  label: { type: "string", description: "Required. What people call it." },
  base: { type: "unknown", description: "Required. What it was when one began." },
  mine: { type: "unknown", description: "Required. What one has made of it." },
  theirs: { type: "unknown", description: "Required. What is on the server now." },
  render: {
    type: "(value: unknown) => ReactNode",
    description: "Draws a value that is more than a text, a number, a date or a list.",
  },
  edit: {
    type: "(props: { value; onValueChange }) => ReactNode",
    description: "An editor for a value of one's own. Without it that choice isn't offered.",
  },
  equal: {
    type: "(a: unknown, b: unknown) => boolean",
    description:
      'By default by what is in them: dates by their time, 40 like "40", and nothing like an empty text.',
  },
};

export default {
  kind: "component",
  id: "save-clash",
  title: "Save Clash",
  description: "Two people saved one record: take yours, theirs or the old value, field by field.",
  category: "overlays",
  keywords: ["merge conflict", "edit conflict", "three way merge", "concurrent save", "resolve"],
  imports: ["SaveClash"],
  usageImports: [{ from: "./api", names: ["save"] }],
  clientUsage: true,
  usage:
    '<SaveClash\n  their={{ name: "Ben" }}\n  fields={[\n    { name: "due", label: "Due", base: "10 May", mine: "12 May", theirs: "14 May" },\n  ]}\n  onResolve={(values) => save(values)}\n/>',
  examples: [
    "save-clash-basic",
    "save-clash-joined",
    "save-clash-own-value",
    "save-clash-in-the-page",
  ],
  exampleTitles: {
    "save-clash-basic": "Choose field by field",
    "save-clash-joined": "What fits together by itself",
    "save-clash-own-value": "A value of your own",
    "save-clash-in-the-page": "A record that was deleted",
  },
  notes: [
    {
      id: "what-the-app-does",
      title: "What your app does",
      text: "It loads and saves nothing. Pass each field as it was when one began, as one has made it and as it is on the server, and save what `onResolve` gives. When they save again meanwhile, pass the new fields: a choice stays unless they have changed that value since, and then it is asked for again. What one has typed is never thrown away. Give it a `key` for another record. `joinFields` does the joining alone. Texts are not joined word by word: a long one is offered in full.",
    },
    {
      id: "and-the-dialog",
      title: "Or a dialog",
      text: "`EditConflictDialog` asks in a dialog for one of two sides. Save Clash stands in the page, also offers the value from before and one of your own, and lists what was joined so that it can be changed.",
    },
  ],
  props: [
    {
      component: "SaveClash",
      rows: ownProps,
      inherits: {
        text: "The ref and any other attribute go to the root. See",
        label: "Base UI Radio Group",
        href: baseUi("radio-group"),
      },
    },
    { component: "ClashField", rows: fieldRows },
  ],
  variants: null,
  keyboard: [
    { keys: "Tab", action: "Moves from field to field and to the buttons." },
    { keys: "Arrow keys", action: "Choose within a field." },
    { keys: "Enter or Space", action: "On Save, saves or goes to the first field still open." },
  ],
  accessibility:
    "A group named by its heading, with a radio group for each field, named by the field and with nothing chosen beforehand. Save with something open says which and goes to the first. A second save by them is said, and the focus stays in the panel. A press on Save in the moment it comes saves nothing and leads to the heading.",
} as const satisfies Item;
