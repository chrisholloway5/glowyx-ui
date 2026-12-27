import type { KeyValueEditorOwnProps, KeyValuePair } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<KeyValueEditorOwnProps> = {
  value: {
    type: "readonly KeyValuePair[]",
    description: "The pairs, when you keep them yourself. The empty row isn't one of them.",
  },
  defaultValue: {
    type: "readonly KeyValuePair[]",
    description: "The pairs at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: KeyValuePair[], details: { reason }) => void",
    description:
      "Called with all pairs at each change. The reason is edit, paste, remove or undo. A pair that was emptied but isn't the last one stays among them.",
  },
  keyLabel: {
    type: "string",
    default: '"Name"',
    description: "What a name is called, above the fields and to screen readers.",
  },
  valueLabel: { type: "string", default: '"Value"', description: "What a value is called." },
  validateKey: {
    type: "(key: string, pairs) => string | null",
    description: "Says why a name can't be used, or null. Asked once the name has been left.",
  },
  secrets: {
    type: '"none" | "optional" | "all"',
    default: '"none"',
    description:
      "Which values show as dots: none, those that people mark with a lock, or all. A button shows one at a time.",
  },
  switches: {
    type: "boolean",
    default: "false",
    description:
      "Puts a checkbox before each row, to leave it out for a while without losing it. Such a pair has off set to true.",
  },
  repeats: {
    type: "boolean",
    default: "false",
    description:
      "Whether a name may be there more than once, as in ?tag=a&tag=b. A paste then adds every pair and changes none.",
  },
  suggestions: {
    type: "readonly string[]",
    description: "Names to choose from, without those that are taken. Others can be typed as well.",
  },
  parse: {
    type: '"env" | "headers" | false',
    default: '"env"',
    description:
      "How a text is read that is pasted into a name. With headers, capitals make no difference between two names.",
  },
  multiline: {
    type: "boolean",
    default: "false",
    description:
      "Whether Enter begins a new line in a value. A pasted value keeps its lines either way.",
  },
  max: { type: "number", description: "How many pairs there can be." },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the fields: 32 or 40 pixels.",
  },
  variant: fieldVariantRow,
  name: {
    type: "string",
    description:
      "The name of the list in a form's data. A pair is sent as name[0].key and name[0].value.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Whether it can be read and copied, but not changed. A form sends it.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Whether it is out of use. A form leaves it out.",
  },
  labels: {
    type: "Partial<KeyValueEditorLabels>",
    description:
      "The other words. set, replace, newValue, undo, unpasted, missing and none are texts, the rest are functions.",
  },
};

const pairRows: PropDocs<KeyValuePair> = {
  id: {
    type: "string",
    required: true,
    description: "Tells the row from the others. A row that people add gets one by itself.",
  },
  key: { type: "string", required: true, description: "The name, such as PORT." },
  value: { type: "string", required: true, description: "The value. Empty when it is locked." },
  secret: {
    type: "boolean",
    description: "With secrets set to optional: whether the value shows as dots.",
  },
  locked: {
    type: "boolean",
    description: "The server has a value and keeps it to itself. The row says “Set”.",
  },
  off: {
    type: "boolean",
    description: "With switches: the pair stays in the list and isn't to be used.",
  },
};

export default {
  kind: "component",
  id: "key-value-editor",
  title: "Key Value Editor",
  description: "Pairs of a name and a value, for variables, headers and labels, pasted as a whole.",
  category: "forms",
  keywords: [
    "environment variables",
    "env editor",
    "headers",
    "labels",
    "secrets",
    "metadata",
    "dictionary",
    "query parameters",
  ],
  imports: ["KeyValueEditor", "Field", "FieldLabel"],
  usage:
    '<Field>\n  <FieldLabel>Environment variables</FieldLabel>\n  <KeyValueEditor\n    name="variables"\n    defaultValue={[{ id: "port", key: "PORT", value: "3000" }]}\n  />\n</Field>',
  examples: [
    "key-value-editor-variables",
    "key-value-editor-headers",
    "key-value-editor-labels",
    "key-value-editor-secrets",
    "key-value-editor-switches",
  ],
  exampleTitles: {
    "key-value-editor-headers": "Names to choose from",
    "key-value-editor-labels": "Up to ten, with a rule for names",
    "key-value-editor-secrets": "Values that are kept secret",
    "key-value-editor-switches": "Pairs to switch off, and names that repeat",
  },
  notes: [
    {
      id: "paste",
      title: "What can be pasted",
      text: "Into any name: a .env file, or with `parse` a block of headers. Comments and `export` are left out, quotes taken off, and a value in quotes keeps its lines. A “#” begins a comment only after a space, so a password with one in it stays whole. A name that is there already gets the new value and doesn't stand twice. A line says how many came in, and Undo takes them back. Whatever was typed since stays.",
    },
    {
      id: "form",
      title: "In a form",
      text: "Pairs are numbered without a gap, and an empty row isn't sent. On your server, `readFormData` turns the names back into a list. While a name is missing or stands twice, a form isn't sent, and the focus goes to that row. An error of your server for the whole list goes to the Field around it. With `secrets` set to optional, a secret pair also sends name[0].secret as true, and with `switches` one that is off sends name[0].off.",
      code: 'const { variables } = readFormData(await request.formData(), {\n  arrays: ["variables"],\n  booleans: ["variables[].secret"],\n});',
    },
    {
      id: "locked",
      title: "Values that the server keeps",
      text: "Don't send a secret back to the page. Mark the pair as `locked` with an empty value: the row says “Set” and has a button to replace it. As long as nothing new is typed, the form sends the pair's id in place of a value, so your server knows which one to keep, also under a new name. Made-up dots are never sent.",
    },
    {
      id: "ids",
      title: "Ids",
      text: "Each pair needs an `id` of its own, such as the one from your database. The name won't do: it changes with every letter, and the row would lose the focus.",
    },
    {
      id: "fields",
      title: "Rows with other fields",
      text: "This has two fields to a row. For guests, links or the lines of an invoice, take Repeater.",
    },
  ],
  props: [
    { component: "KeyValueEditor", rows, inherits: renderNote("div") },
    { component: "KeyValuePair", rows: pairRows },
  ],
  size: {
    limit: 7_000,
    why: "Rows with secrets, lines and suggestions, a paste that is read and can be undone, checks and a form's data are one editor.",
  },
  variants: {
    axes: {
      size: ["sm", "md"],
      secrets: ["none", "optional", "all"],
      state: [
        "default",
        "empty",
        "same name twice",
        "locked value",
        "switched off",
        "disabled",
        "read-only",
      ],
    },
    except: [
      {
        when: { secrets: ["none"], state: ["locked value"] },
        why: "Only a secret is locked.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "From the name to the value, to the row's buttons, and on to the next row.",
    },
    {
      keys: "Ctrl+Z or Cmd+Z",
      action:
        "Right after a paste or a removed row, takes that back. After typing, it is the browser's own undo.",
    },
    { keys: "Escape", action: "In a value that is being replaced: keeps the old one." },
    { keys: "Enter", action: "Sends the form. In a value with several lines, begins a new one." },
  ],
  accessibility:
    "It is a group with a list of rows, and takes its name from the FieldLabel, or give it an aria-label. Each field has a whole name of its own, such as “Name, row 2” and “Value of PORT”, and so has each button: “Remove PORT”. The checkbox before a row is called “Use PORT”. The heads above the columns are for the eye alone. Rows that come and go are spoken, values never are. After a row is removed, the focus is on the next one's button. A wrong name is marked, and its message is read with the field.",
  variables: [
    {
      name: "--glowyx-key-value-editor-gap",
      default: "0.375rem",
      description: "The space between two pairs.",
      part: "key-value-editor-list",
    },
  ],
} as const satisfies Item;
