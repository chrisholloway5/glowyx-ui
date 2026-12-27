import type {
  ActionsCellOwnProps,
  BarCellOwnProps,
  BooleanCellOwnProps,
  CopyCellOwnProps,
  DateCellOwnProps,
  EmptyCellOwnProps,
  LinkCellOwnProps,
  NumberCellOwnProps,
  PersonCellOwnProps,
  ProgressCellOwnProps,
  StatusCellOwnProps,
  TagsCellOwnProps,
  TextCellOwnProps,
  TrendCellOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const emptyLabel = {
  type: "string",
  default: '"No value"',
  description: "What a screen reader reads where nothing is known.",
} as const;
const shared = {
  muted: {
    type: "boolean",
    default: "false",
    description: "Quieter, for what matters less than the rest of the row.",
  },
  emptyLabel,
} as const;
const locale = {
  type: "Intl.LocalesArgument",
  default: "the visitor's",
  description: "The language that it is written in.",
} as const;

const text: PropDocs<TextCellOwnProps> = {
  children: { type: "string | null", description: "The text." },
  lines: {
    type: "1 | 2 | 3",
    default: "1",
    description:
      "How many lines it takes. What is cut off shows in a tooltip after one line, and by a press on the text after two or three.",
  },
  moreLabel: {
    type: "string",
    default: '"Show the whole text"',
    description: "The name of the button that shows all of it.",
  },
  ...shared,
};
const number: PropDocs<NumberCellOwnProps> = {
  value: {
    type: "number | bigint | string | null",
    required: true,
    description: "The number, also as a text. Zero is a value.",
  },
  scale: {
    type: "{ min: number; max: number }",
    description:
      "Tints the cell in five steps by where the number is between the two. A tinted number isn't muted.",
  },
  ...shared,
};
const date: PropDocs<DateCellOwnProps> = {
  value: {
    type: "string | number | Date | null",
    required: true,
    description:
      'A day such as "2026-03-29", which is that day everywhere, or a moment: an ISO text with its zone, milliseconds or a Date.',
  },
  relative: {
    type: "boolean",
    default: "false",
    description: "Says how long ago it was, and writes the date after a week.",
  },
  dateStyle: {
    type: '"full" | "long" | "medium" | "short"',
    default: '"medium"',
    description: "How the date is written.",
  },
  timeStyle: {
    type: '"short" | "medium" | "none"',
    default: '"none"',
    description: "Writes the time of a moment too.",
  },
  format: {
    type: "Intl.DateTimeFormatOptions",
    description: "The parts of the date one by one. It wins over the two styles.",
  },
  timeZone: {
    type: "string",
    default: "the visitor's",
    description: "Whose day it is. DateSettingsProvider sets it for all.",
  },
  locale,
  now: {
    type: "string | number | Date",
    description: "The time on the server, so that its HTML has the words of `relative` already.",
  },
  ...shared,
};
const person: PropDocs<PersonCellOwnProps> = {
  name: {
    type: "string | null",
    required: true,
    description: "Its initials stand in for a picture.",
  },
  shape: {
    type: '"circle" | "square"',
    default: '"circle"',
    description: "A square is for a company, a product or a file.",
  },
  ...shared,
};
const status: PropDocs<StatusCellOwnProps> = {
  children: { type: "ReactNode", description: "The word." },
  emptyLabel,
};
const tags: PropDocs<TagsCellOwnProps> = {
  tags: { type: "readonly string[] | null", required: true, description: "The words." },
  max: {
    type: "number",
    default: "2",
    description: "So many are seen, and the others behind a button such as +3.",
  },
  label: { type: "string", default: '"Tags"', description: "What they are, for screen readers." },
  moreLabel: {
    type: "(count: number) => string",
    default: '"3 more"',
    description: "The name of the button.",
  },
  emptyLabel,
};
const link: PropDocs<LinkCellOwnProps> = {
  children: {
    type: "string",
    description: "The words. Default: the address without its beginning, cut in its middle.",
  },
  ...shared,
};
const copy: PropDocs<CopyCellOwnProps> = {
  value: {
    type: "string | null",
    required: true,
    description: "The whole of it is copied, however little is seen.",
  },
  short: {
    type: "boolean",
    default: "false",
    description: "Shows only the beginning and the end of an id.",
  },
  copyLabel: {
    type: "(value: string) => string",
    default: '"Copy ord_7Qm2"',
    description: "The name of the button.",
  },
  ...shared,
};
const boolean: PropDocs<BooleanCellOwnProps> = {
  value: { type: "boolean | null", required: true, description: "Null is neither yes nor no." },
  labels: {
    type: "{ true?: string; false?: string }",
    default: '"Yes" and "No"',
    description: "The words.",
  },
  ...shared,
};
const progress: PropDocs<ProgressCellOwnProps> = {
  value: { type: "number | null", required: true, description: "How much is done, from 0 to 1." },
  locale,
  emptyLabel,
};
const bar: PropDocs<BarCellOwnProps> = {
  value: { type: "number | null", required: true, description: "The number." },
  max: {
    type: "number",
    required: true,
    description: "What a full bar stands for: the highest number of the column.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description: "How the number is written, such as a currency.",
  },
  locale,
  ...shared,
};
const trend: PropDocs<TrendCellOwnProps> = {
  values: {
    type: "readonly (number | null)[] | null",
    required: true,
    description: "The values, oldest first. Null leaves a gap.",
  },
  describe: {
    type: "(trend: { direction; change; points }) => string",
    default: '"Up 12% over 7 points"',
    description: "What a screen reader reads.",
  },
  locale,
  ...shared,
};
const actions: PropDocs<ActionsCellOwnProps> = {
  label: {
    type: "string",
    required: true,
    description: "What the row is, such as order 1042. It ends the button's name.",
  },
  children: { type: "ReactNode", description: "The items of the menu." },
  first: {
    type: "ReactNode",
    description: "Up to two buttons before the menu, for what is done most.",
  },
  menuLabel: {
    type: "(label: string) => string",
    default: '"Actions for order 1042"',
    description: "The name of the menu's button.",
  },
};
const empty: PropDocs<EmptyCellOwnProps> = {
  label: { ...emptyLabel, description: "What a screen reader reads in place of the dash." },
};

const also = (label: string, id: string) => ({
  text: "Also takes every prop of",
  label,
  href: `/docs/components/${id}/`,
});

export default {
  kind: "component",
  id: "data-table-cells",
  title: "Data Table Cells",
  description:
    "Cells for what tables mostly hold: money, dates, people, states, tags, ids and small charts.",
  category: "data-display",
  keywords: [
    "table cell",
    "cell renderer",
    "column types",
    "heat map",
    "in-cell bar",
    "row actions",
    "null value",
  ],
  imports: ["DataTable", "DateCell", "NumberCell", "PersonCell", "useDataTable"],
  usageImports: [{ from: "glowyx-ui", names: ["type DataColumn"] }],
  usage:
    'const columns: DataColumn<{ client: string; total: number; due: string }>[] = [\n  { id: "client", header: "Client", cell: (order) => <PersonCell name={order.client} /> },\n  {\n    id: "total",\n    header: "Total",\n    align: "end",\n    cell: (order) => (\n      <NumberCell value={order.total} format={{ style: "currency", currency: "EUR" }} />\n    ),\n  },\n  { id: "due", header: "Due", cell: (order) => <DateCell value={order.due} /> },\n];\n\nexport function Orders({ orders }: { orders: { client: string; total: number; due: string }[] }) {\n  const table = useDataTable({ rows: orders, columns, getRowId: (order) => order.client });\n  return <DataTable table={table} label="Orders" />;\n}',
  clientUsage: true,
  examples: [
    "data-table-cells-every-kind",
    "data-table-cells-heat-table",
    "data-table-cells-missing-values",
  ],
  exampleTitles: {
    "data-table-cells-every-kind": "Every kind",
    "data-table-cells-heat-table": "Tinted by size",
    "data-table-cells-missing-values": "Missing values",
  },
  notes: [
    {
      id: "value",
      title: "The cell and its value",
      text: "A cell only draws. Sorting, filters, search and export read the column's `value`, which is the row's property with the column's `id` unless you say otherwise. So give a column of tags or of a trend a `value` too: `value: ({ tags }) => tags.join(\", \")`.",
    },
    {
      id: "missing",
      title: "Nothing, zero and no",
      text: "Null, undefined, NaN, an empty text and a date that is none are drawn as a dash, and read as “No value”. Zero and false are values. So a sum over nothing never shows NaN, and nobody takes a gap for a zero.",
    },
    {
      id: "elsewhere",
      title: "Outside a data table",
      text: 'They work in any `TableCell`, in a list and in a card. A number stands where its cell puts it: give the column `align: "end"`, or the cell `numeric`.',
    },
    {
      id: "days",
      title: "Days and time zones",
      text: "A text without a time, such as `2026-03-29`, is a day and stays it everywhere. A moment becomes the day it is where the reader is, or in `timeZone`.",
    },
  ],
  props: [
    { component: "TextCell", rows: text, inherits: renderNote("span") },
    {
      component: "NumberCell",
      rows: number,
      inherits: also("Number Text", "number-text"),
    },
    {
      component: "DateCell",
      rows: date,
      inherits: { ...renderNote("span"), text: "Also takes any time attribute. More on render in" },
    },
    { component: "PersonCell", rows: person, inherits: also("Avatar Name", "avatar-extras") },
    { component: "StatusCell", rows: status, inherits: also("Status", "status") },
    { component: "TagsCell", rows: tags, inherits: renderNote("span") },
    { component: "LinkCell", rows: link, inherits: also("Link", "link") },
    { component: "CopyCell", rows: copy, inherits: renderNote("span") },
    { component: "BooleanCell", rows: boolean, inherits: renderNote("span") },
    { component: "ProgressCell", rows: progress, inherits: renderNote("span") },
    { component: "BarCell", rows: bar, inherits: renderNote("span") },
    { component: "TrendCell", rows: trend, inherits: renderNote("span") },
    { component: "ActionsCell", rows: actions, inherits: renderNote("span") },
    { component: "EmptyCell", rows: empty, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      kind: [
        "text",
        "number",
        "money",
        "date",
        "person",
        "status",
        "tags",
        "link",
        "copy",
        "boolean",
        "progress",
        "trend",
        "bar",
        "actions",
        "empty",
      ],
      size: ["sm", "md", "lg"],
      muted: ["off", "on"],
    },
    except: [
      {
        when: { kind: ["status", "tags", "progress", "actions", "empty"], muted: ["on"] },
        why: "These have no quieter look: a state is meant to be seen, and the others are quiet already.",
      },
    ],
  },
  size: {
    limit: 3400,
    why: "Fourteen small components that share how a missing value looks. An app that takes a few of them loads only those.",
  },
  keyboard: [
    { keys: "Enter", action: "On a text that is cut or on +3, shows the rest. Escape closes it." },
    { keys: "Enter", action: "On the three dots, opens the menu of the row." },
    { keys: "Tab", action: "Goes on to the next link, button or cut text of the row." },
  ],
  accessibility:
    "Every cell says in words what it shows: yes or no beside its sign, the number beside its bar, and “Up 12% over 7 points” for a trend. The menu of a row is named after the row. On all five tints the text keeps a contrast of 4.5 to 1.",
  motion: "Nothing moves, but for the menu and the popovers as they open.",
} as const satisfies Item;
