import type {
  PreferenceMatrixColumn,
  PreferenceMatrixLabels,
  PreferenceMatrixOwnProps,
  PreferenceMatrixRow,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const own: PropDocs<PreferenceMatrixOwnProps> = {
  label: { type: "ReactNode", description: "What the table is about: its caption." },
  showLabel: {
    type: "boolean",
    default: "true",
    description:
      "Whether the caption is seen. Turn it off below a heading that says the same; a screen reader reads it anyway.",
  },
  columns: { type: "PreferenceMatrixColumn[]", description: "The columns, see below." },
  rows: {
    type: "PreferenceMatrixRow[]",
    description: "The rows, see below. With groups too, these come first.",
  },
  groups: {
    type: "{ id: string; label: string; rows: PreferenceMatrixRow[] }[]",
    description: "The rows under headings. A group without rows isn't drawn.",
  },
  value: {
    type: "Record<row, Record<column, boolean>>",
    description: "What is on, when you control it. A missing entry is off.",
  },
  defaultValue: {
    type: "Record<row, Record<column, boolean>>",
    default: "{}",
    description: "What is on at the start.",
  },
  onValueChange: {
    type: "(value, { row, column, checked, cells }) => void",
    description:
      "Runs with everything that is on now, and with what was changed. row is null for the tick over a column, and column for the tick of a row; cells lists all that changed.",
  },
  control: {
    type: '"checkbox" | "switch"',
    default: '"checkbox"',
    description: "What stands in the cells.",
  },
  locks: {
    type: 'Record<"row:column", string>',
    description: "Cells that can't be changed, each with the reason.",
  },
  toggleColumn: {
    type: "boolean",
    default: "false",
    description: "Adds a tick to each column's head that changes the whole column.",
  },
  toggleRow: {
    type: "boolean",
    default: "false",
    description: "Adds a tick to each row's head that changes the whole row.",
  },
  pending: {
    type: '"row:column"[]',
    description: "The cells that are being saved. They show it and can't be changed meanwhile.",
  },
  errors: {
    type: "Record<row, string>",
    description: "What went wrong, shown in the row and read aloud once.",
  },
  layout: {
    type: '"auto" | "table" | "list"',
    default: '"auto"',
    description: "A table, a list, or by its own width: a list below 36rem.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The height of the rows." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes every control out of use.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows what is on as signs in place of controls.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the first headings in the list. In the table they are header cells.",
  },
  labels: {
    type: "Partial<PreferenceMatrixLabels>",
    description: "The words it writes itself, for another language.",
  },
};

const column: PropDocs<PreferenceMatrixColumn> = {
  id: { type: "string", description: "Its key in the value." },
  label: { type: "string", description: "Its name, also in the name of each control." },
  icon: { type: "ReactNode", description: "A small icon over the word." },
  description: { type: "ReactNode", description: "A short line below the word." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes the whole column out of use. What was chosen in it can still be read.",
  },
  reason: {
    type: "ReactNode",
    description:
      "Why it is out of use, and what to do about it. It takes the place of the description.",
  },
};

const row: PropDocs<PreferenceMatrixRow> = {
  id: { type: "string", description: "Its key in the value." },
  label: { type: "string", description: "Its name, also in the name of each control." },
  description: { type: "ReactNode", description: "A line below the label." },
  without: { type: "string[]", description: "The ids of the columns it has no cell for." },
};

const labels: PropDocs<PreferenceMatrixLabels> = {
  cell: {
    type: "(column: string, row: string) => string",
    default: '"Email: Comments"',
    description: "The name of a control.",
  },
  toggleColumn: {
    type: "(column: string) => string",
    default: '"Email: all"',
    description: "The name of the tick over a column.",
  },
  toggleRow: {
    type: "(row: string) => string",
    default: '"All: Comments"',
    description: "The name of the tick of a row.",
  },
  changes: {
    type: "(count: number) => string",
    default: '"Changes 3 settings"',
    description: "What such a tick will do, read after its name.",
  },
  notAvailable: {
    type: "string",
    default: '"Not available"',
    description: "Said for a cell that isn't there.",
  },
  on: { type: "string", default: '"On"', description: "Said for a cell that is on, read-only." },
  off: { type: "string", default: '"Off"', description: "Said for a cell that is off, read-only." },
  all: {
    type: "string",
    default: '"All"',
    description: "The heading over the ticks of whole columns in the list.",
  },
};

export default {
  kind: "component",
  id: "preference-matrix",
  title: "Preference Matrix",
  description: "A table of switches or ticks: what against where, or who against what.",
  category: "forms",
  keywords: [
    "notification settings",
    "permissions table",
    "roles and rights",
    "checkbox grid",
    "channels",
    "settings table",
  ],
  imports: ["PreferenceMatrix"],
  usage:
    'export function Notifications() {\n  return (\n    <PreferenceMatrix\n      label="Notifications"\n      columns={[\n        { id: "email", label: "Email" },\n        { id: "push", label: "Push" },\n      ]}\n      rows={[\n        { id: "comments", label: "Comments on my tasks" },\n        { id: "due", label: "Due dates" },\n      ]}\n      defaultValue={{ comments: { email: true } }}\n    />\n  );\n}',
  examples: [
    "preference-matrix-basic",
    "preference-matrix-notifications",
    "preference-matrix-roles",
    "preference-matrix-switches",
    "preference-matrix-read-only",
  ],
  exampleTitles: {
    "preference-matrix-notifications": "Saved cell by cell",
    "preference-matrix-roles": "Roles, with locked cells and ticks for all",
    "preference-matrix-switches": "Switches in a list",
  },
  notes: [
    {
      id: "saving",
      title: "Saving each change",
      text: "The matrix sends nothing. In `onValueChange` show the new value at once, name its `cells` in `pending` while you save them, and put only those back when saving fails, with a word in `errors`. Set the value from the one before, as the second example does: other cells may have changed meanwhile.",
    },
    {
      id: "locks",
      title: "Locked, out of use or not there",
      text: "`locks` is for a single cell and shows its reason on hover, focus or a press, and in the list always. A column that is out of use as a whole, such as text messages without a phone number, has `disabled` and a `reason` in its head: its choices stay as they are and can be read. `without` is for what makes no sense, and leaves a dash.",
    },
    {
      id: "list",
      title: "Table and list",
      text: 'Both are the same elements, so the focus and every state stay when the width changes. The list comes below 36rem of its own width, whatever the window\'s. With more than five or six columns, choose `layout="list"` yourself or let the table scroll sideways.',
    },
    {
      id: "form",
      title: "Not for a form",
      text: "It has no `name` and sends no values with a form. In a form, write the value you control into the request yourself.",
    },
  ],
  props: [
    { component: "PreferenceMatrix", rows: own, inherits: renderNote("div") },
    { component: "A column", rows: column },
    { component: "A row", rows: row },
    { component: "labels", rows: labels },
  ],
  variants: {
    axes: {
      control: ["checkbox", "switch"],
      size: ["sm", "md"],
      layout: ["table", "list"],
      state: ["default", "locked", "saving", "disabled", "read-only"],
    },
    except: [
      {
        when: { state: ["read-only"], control: ["switch"] },
        why: "Read-only shows signs, whatever the control.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the next control, row by row. A locked cell is one too." },
    { keys: "Space", action: "Turns it on or off." },
    { keys: "Escape", action: "Closes the reason of a locked cell." },
  ],
  accessibility:
    'A real table with a caption and header cells, and each control is named by its column and its row: "Email: Comments on my tasks". In the list the headings take the place of the table. A locked cell can be focused and is described by its reason, and a tick for all says how many settings it changes. An error is read once, politely, when it comes up. Read-only cells are text and no stops of the Tab key.',
  motion:
    "Only the sign beside a cell that is being saved turns, and stands still with reduced motion.",
  size: {
    limit: 4000,
    why: "It is a table and a list in one, and its classes stand in it for both.",
  },
} as const satisfies Item;
