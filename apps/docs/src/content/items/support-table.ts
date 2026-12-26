import type { SupportTableOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<SupportTableOwnProps> = {
  label: {
    type: "string",
    required: true,
    description: 'Names the table for screen readers, such as "What browsers can do".',
  },
  columns: {
    type: "SupportTableColumn[]",
    required: true,
    description:
      "Browsers, versions or plans, each with id and label. Neighbours with the same group stand under one head, an icon stands over the label, and with pinned a column goes to the front and stays in sight.",
  },
  rows: {
    type: "SupportTableRow[]",
    required: true,
    description:
      "The features: id, label, and cells by the id of the column. href makes the label a link, description is a line below it, and neighbours with the same group stand under one head.",
  },
  notes: {
    type: '"below" | "popover"',
    default: '"below"',
    description:
      "Whether the notes stand below the table, or show where their number is pressed. On paper they always stand below it.",
  },
  differencesOnly: {
    type: "boolean",
    description:
      "Whether rows that are the same everywhere are left out, when you keep it yourself.",
  },
  defaultDifferencesOnly: {
    type: "boolean",
    default: "false",
    description: "Whether they are left out at first.",
  },
  onDifferencesOnlyChange: {
    type: "(differencesOnly: boolean) => void",
    description: "Called when somebody presses the switch.",
  },
  showDifferencesSwitch: {
    type: "boolean",
    default: "true",
    description: "Shows the switch, with two columns or more.",
  },
  column: {
    type: "string",
    description:
      "On a phone, the id of the column that is shown, when you keep it yourself. Use it with onColumnChange.",
  },
  defaultColumn: {
    type: "string",
    description:
      "On a phone, the column that is shown at first, such as the visitor's own browser. Without it, the first.",
  },
  onColumnChange: {
    type: "(id: string) => void",
    description: "Called when somebody takes another column on a phone.",
  },
  share: {
    type: "Record<string, number>",
    description:
      "How much of your audience each column has, in percent by its id. Each feature then has a sum of them.",
  },
  legend: {
    type: "boolean",
    default: "true",
    description: "Explains the signs below the table, those that are in it.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description: "How much room the rows and the signs have.",
  },
  maxHeight: {
    type: "number | string",
    description:
      "The most height the table takes, in px or as CSS. It then scrolls under its head, also when it is wider than the page.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the heading over the notes.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Without it, the visitor's own.",
  },
  labels: {
    type: "Partial<SupportTableLabels>",
    description:
      'The words, for another language. Texts: yes, partly, no, unknown, feature, share, differences, allSame, column, legend, notes, note and empty. Functions: since, partlyShare, hidden and back. Defaults: "Yes", "Partly", "No", "Not known", "Feature", "Share", "Only differences", "They are the same in all of this", "Show", "Signs", "Notes", "Note", "Nothing to show yet", "since 17.2", "+ 2.1% partly", "3 rows are the same", "Back to reference 1".',
  },
};

export default {
  kind: "component",
  id: "support-table",
  title: "Support Table",
  description:
    "Which features work where: in browsers, versions or plans, since when and with what limits.",
  category: "data-display",
  keywords: ["browser support", "compatibility table", "feature matrix", "versions", "plans"],
  imports: ["SupportTable"],
  usage:
    'const columns = [\n  { id: "web", label: "Web" },\n  { id: "phone", label: "Phone" },\n];\n\nconst rows = [\n  { id: "export", label: "Export", cells: { web: "yes", phone: "no" } },\n  {\n    id: "print",\n    label: "Print",\n    cells: {\n      web: { state: "yes", since: "3.1" },\n      phone: { state: "partly", note: "One page at a time." },\n    },\n  },\n] as const;\n\nexport function Support() {\n  return <SupportTable label="What works where" columns={columns} rows={rows} />;\n}',
  examples: ["support-table-basic", "support-table-plans", "support-table-versions"],
  exampleTitles: {
    "support-table-plans": "What is in which plan",
    "support-table-versions": "Many versions",
  },
  notes: [
    {
      id: "states",
      title: "Four states",
      text: 'A cell is `"yes"`, `"partly"`, `"no"` or `"unknown"`, or an object that adds `since` and `note`. A cell that is left out isn\'t known, which is not a no: nobody has looked yet. Say in a note what is missing where the state is `"partly"`. Without one the console warns while you develop.',
    },
    {
      id: "one-note",
      title: "Notes are numbered once",
      text: "The same text in several cells is one note with one number, so keep it in a constant. An element is the same note when it is the same element. The numbers follow the table from the top, and those of rows and columns that aren't shown are left out.",
    },
    {
      id: "differences",
      title: "What counts as a difference",
      text: "Only the state does. A row in which every browser says yes is the same everywhere, though each has it since another version. What isn't known differs from a no.",
    },
    {
      id: "phones",
      title: "On a phone",
      text: "Below 36rem of its own width one column stands beside the names, and with three or more a list over the table takes another one there. The states are written out then, and the sum of `share` stands below the name. Give `defaultColumn` when you know what your visitor uses.",
    },
    {
      id: "wide",
      title: "Many columns",
      text: "The table scrolls sideways under the names, which stay, and so does a column with `pinned`. Its head stays while the page scrolls as long as the table isn't wider than its place. With `maxHeight` it stays in both cases.",
    },
  ],
  props: [
    {
      component: "SupportTable",
      rows: { ...rows, render: renderRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      notes: ["below", "popover"],
      density: ["comfortable", "compact"],
      scope: ["all", "differences"],
    },
  },
  size: {
    limit: 4600,
    why: "A table with heads of two rows, columns that stay, one column at a time on a phone, sums, notes, the legend and a switch.",
  },
  variables: [
    {
      name: "--glowyx-support-table-name",
      default: "10rem",
      description: "The width of the names, where they don't take a third of the table.",
    },
    {
      name: "--glowyx-support-table-column",
      default: "5.5rem",
      description: "How narrow a column gets before the table scrolls.",
    },
  ],
  keyboard: [
    {
      keys: "Space",
      action: "On the switch, leaves out the rows that are the same, or brings them back.",
    },
    {
      keys: "Enter",
      action: "On the number of a note, goes to the note or shows it there.",
    },
    {
      keys: "ArrowUp and ArrowDown",
      action: "On a phone, in the list over the table, take another column.",
    },
    {
      keys: "ArrowLeft and ArrowRight",
      action: "On the table, when it is wider than its place, scroll it.",
    },
  ],
  accessibility:
    "It is a table with heads for its columns, their groups and its rows, so a screen reader names both for each cell. Every sign has its word, which is read in its place, and the legend shows it to everybody else. The number of a note is a link that is read as “Note 1”, and the list below has a way back to each place. How many rows the switch leaves out is said politely.",
  motion: "Nothing in it moves, but for the switch.",
} as const satisfies Item;
