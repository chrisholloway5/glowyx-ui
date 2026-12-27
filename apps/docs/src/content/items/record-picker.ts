import type { RecordPickerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<RecordPickerOwnProps> = {
  load: {
    type: "({ query, cursor, signal }) => Promise<{ items: Item[]; cursor?: string | null }>",
    required: true,
    description: "Asks your server for the records that fit the query, page by page.",
  },
  getId: { type: "(item: Item) => string", required: true, description: "The value of a record." },
  getTitle: {
    type: "(item: Item) => string",
    required: true,
    description: "The title in the list, in the field and on a chip.",
  },
  kindLabel: {
    type: "{ one: string; other: string }",
    required: true,
    description: "What the records are called, such as customer and customers.",
  },
  getHref: {
    type: "(item: Item) => string | undefined",
    description: "Where a chip leads. An address that runs a script stays text.",
  },
  getIcon: { type: "(item: Item) => ReactNode", description: "An icon of the record's kind." },
  fields: {
    type: "{ id, label, value(item), align? }[]",
    description: "Up to three facts, in columns, or in lines where the list is narrow.",
  },
  canChoose: {
    type: "(item: Item) => true | string",
    description: "true, or why it can't be chosen. It stays in reach of the keys, with the reason.",
  },
  onCreate: {
    type: "(query: string) => Promise<Item | null>",
    description:
      "Makes a record of what was typed. null means that the person gave up. Reject when it fails.",
  },
  knownRecords: {
    type: "readonly Item[]",
    description:
      "Records whose ids stand in value already, so that their titles are there at once.",
  },
  multiple: { type: "boolean", default: "false", description: "Whether several can be joined." },
  value: {
    type: "string | null, or readonly string[] with multiple",
    description: "The id of what is chosen, null for nothing.",
  },
  defaultValue: {
    type: "string | null, or readonly string[] with multiple",
    description: "What is chosen to begin with, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value, details: RecordPickerDetails<Item>) => void",
    description:
      "Called with the new ids. details holds the records and the reason, and cancel() refuses it.",
  },
  max: { type: "number", description: "How many can be joined at most." },
  labels: { type: "Partial<RecordPickerLabels>", description: "The words, English by default." },
  disabled: { type: "boolean", default: "false", description: "Whether it is out of use." },
  readOnly: { type: "boolean", default: "false", description: "Whether the choice is fixed." },
  required: { type: "boolean", default: "false", description: "Whether something must be chosen." },
  placeholder: { type: "string", description: "What shows while nothing is chosen." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  delay: {
    type: "number",
    default: "250",
    description: "How long the typing has to pause before a request goes out, in milliseconds.",
  },
  name: { type: "string", description: "The name in a form, which gets one id for each record." },
  form: { type: "string", description: "The id of a form that isn't around it." },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what load or onCreate threw. Without it, that goes to the console.",
  },
  open: { type: "boolean", description: "Whether the list is open. Use with onOpenChange." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the list is open at the start.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when the list opens or closes.",
  },
  container: containerRow("the list"),
};

export default {
  kind: "component",
  id: "record-picker",
  title: "Record Picker",
  description: "Joins records from another list: search, choose, see them as chips or make one.",
  category: "forms",
  keywords: ["relation field", "linked records", "lookup", "reference picker", "related items"],
  imports: ["RecordPicker", "Field", "FieldLabel"],
  clientUsage: true,
  usage:
    'interface Customer {\n  id: string;\n  name: string;\n}\n\nexport function CustomerField() {\n  return (\n    <Field>\n      <FieldLabel>Customer</FieldLabel>\n      <RecordPicker\n        name="customer"\n        load={async ({ query, cursor, signal }) => {\n          const search = new URLSearchParams({ query, cursor: cursor ?? "" });\n          const answer = await fetch("/api/customers?" + search, { signal });\n          if (!answer.ok) throw new Error("The customers could not be loaded");\n          return answer.json();\n        }}\n        getId={(customer: Customer) => customer.id}\n        getTitle={(customer: Customer) => customer.name}\n        kindLabel={{ one: "customer", other: "customers" }}\n      />\n    </Field>\n  );\n}',
  examples: [
    "record-picker-basic",
    "record-picker-several",
    "record-picker-create",
    "record-picker-limit",
  ],
  exampleTitles: {
    "record-picker-several": "Several records with links",
    "record-picker-create": "Make a new one",
    "record-picker-limit": "A limit, and one that can't be chosen",
  },
  notes: [
    {
      id: "value",
      title: "Ids, not records",
      text: "The value is one id or a list of them, which is what a form submits. The records come along in `details.records`. Give those that are chosen already in `knownRecords`, or the field shows their ids until a search brings them.",
    },
    {
      id: "create",
      title: "Making a new one",
      text: "`onCreate` gets the typed text and gives back the new record. It may open a dialog of your own and give `null` when the person closes it. The picker opens no form itself. It isn't offered for a title that the list has already.",
    },
    {
      id: "people",
      title: "For people",
      text: "Choose colleagues with People Picker, which knows of teams, absence and guests.",
    },
  ],
  props: [
    {
      component: "RecordPicker",
      rows,
      inherits: {
        text: "Every other prop goes to the input; className styles the field. More on the input in",
        label: "Base UI Combobox",
        href: baseUi("combobox"),
      },
    },
  ],
  variants: { axes: { size: ["sm", "md", "lg"], choice: ["single", "multiple"] } },
  keyboard: [
    { keys: "Typing", action: "Opens the list and searches after a short pause." },
    {
      keys: "Arrow Down or Arrow Up",
      action: "Moves between the options and the one that creates.",
    },
    { keys: "Enter", action: "Chooses or creates. While a search runs, it does nothing." },
    { keys: "Tab", action: "Goes to the links of the chips and to the field." },
    { keys: "Backspace", action: "In the empty field, goes to the last chip; again, removes it." },
    { keys: "Escape", action: "Closes the list." },
  ],
  accessibility:
    "A combobox with a list. An option reads its title and then each fact with its label. One that can't be chosen is marked as disabled, stays in reach of the keys and says why. Making a new one is an option too. Give the field a FieldLabel or an aria-label.",
  motion: "The list fades in as every popup does; with reduced motion it appears at once.",
} as const satisfies Item;
