import type {
  DataTableViewsLabels,
  DataTableViewsOwnProps,
  TableView,
  UseSavedViewsOptions,
  UseStoredTableOptions,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const viewsProps: PropDocs<DataTableViewsOwnProps> = {
  table: { type: "ViewedTable", description: "Required. What useDataTable returns." },
  views: { type: "readonly TableView[]", description: "Required. The views, in their order." },
  value: {
    type: "string",
    description:
      "The id of the current view, when you hold it yourself. With an id that isn't there, none is marked.",
  },
  defaultValue: {
    type: "string",
    description:
      "The view to begin with, by default the first. It isn't applied by itself: begin the table with the same state.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called with the id when another view is picked.",
  },
  onCreate: {
    type: "(name: string, state: Partial<DataTableState>) => string | void | Promise<string | void>",
    description:
      "Makes a view out of the table as it is. Return its id, or a promise of it, and it becomes the current one.",
  },
  onUpdate: {
    type: "(id: string, state: Partial<DataTableState>) => unknown",
    description: "Saves the changes to a view. The state has the same parts as the view's own.",
  },
  onRename: {
    type: "(id: string, name: string) => unknown",
    description: "Gives a view another name. It is trimmed and never empty.",
  },
  onDelete: {
    type: "(id: string) => unknown",
    description:
      "Deletes a view, after people were asked. The one next to it becomes the current one.",
  },
  onReorder: {
    type: "(ids: string[]) => unknown",
    description: "Called with the ids of all views in their new order.",
  },
  slices: {
    type: "readonly TableViewSlice[]",
    default: '["search", "filters", "sort", "hidden", "order", "pinned"]',
    description:
      "The parts of the table that a new view holds. There are also widths and pageSize.",
  },
  display: {
    type: '"tabs" | "menu"',
    default: '"tabs"',
    description: "Side by side, or behind one button where there is little room or many views.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "32, 40 or 44px high, as Button.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the counts. By default the visitor's.",
  },
  labels: {
    type: "Partial<DataTableViewsLabels>",
    description: "The texts, for another language. See below.",
  },
};

const view: PropDocs<TableView> = {
  id: { type: "string", description: "Always the same one, whatever the view is called." },
  name: { type: "string", description: "What people read. Two views may have the same." },
  icon: { type: "ReactNode", description: "Stands before the name." },
  state: {
    type: "Partial<DataTableState>",
    description:
      "What the view sets. What it doesn't name stays as it is. A page, a selection and open rows are ignored.",
  },
  locked: {
    type: "boolean",
    default: "false",
    description:
      "Nobody can change, rename or delete it. A changed one can still be saved as another.",
  },
  count: { type: "number", description: "How many rows it shows, when you know." },
};

const labels: PropDocs<DataTableViewsLabels> = {
  views: { type: "string", default: '"Views"', description: "Names the views together." },
  view: {
    type: "string",
    default: '"View:"',
    description: "Read before the name on the button of the display menu.",
  },
  more: {
    type: "(count: number) => string",
    default: '"3 more"',
    description: "On the button for the views that don't fit.",
  },
  changed: {
    type: "string",
    default: '"changed"',
    description: "Said for the dot of a changed view.",
  },
  locked: { type: "string", default: '"locked"', description: "Said for the lock." },
  options: {
    type: "(name: string) => string",
    default: '"Options for Late"',
    description: "Names the button beside the current view.",
  },
  save: { type: "string", default: '"Save changes"', description: "On the button for that." },
  saveAs: { type: "string", default: '"Save as new"', description: "On the button for that." },
  undo: { type: "string", default: '"Undo changes"', description: "On the button for that." },
  rename: {
    type: "string",
    default: '"Rename"',
    description: "In the options, and over the field for the name.",
  },
  moveEarlier: { type: "string", default: '"Move earlier"', description: "In the options." },
  moveLater: { type: "string", default: '"Move later"', description: "In the options." },
  delete: {
    type: "string",
    default: '"Delete"',
    description: "In the options, and on the button that confirms it.",
  },
  deleteTitle: {
    type: "(name: string) => string",
    default: '"Delete “Late”?"',
    description: "Asks before a view is deleted.",
  },
  deleteText: {
    type: "string",
    default: '"The rows of the table stay."',
    description: "Stands below that question.",
  },
  cancel: { type: "string", default: '"Cancel"', description: "Keeps the view." },
  newView: { type: "string", default: '"New view"', description: "Over the field for its name." },
  name: { type: "string", default: '"Name"', description: "The label of that field." },
  submit: { type: "string", default: '"Save"', description: "On the button below that field." },
  nameMissing: {
    type: "string",
    default: '"Give it a name."',
    description: "Said of an empty name.",
  },
  failed: {
    type: "string",
    default: '"Something went wrong. Try again."',
    description: "Said when a handler fails and its error has no message.",
  },
};

const saved: PropDocs<UseSavedViewsOptions> = {
  storageKey: {
    type: "string",
    description: "Required. Where they are stored in this browser. Another one for each table.",
  },
  defaults: {
    type: "readonly TableView[]",
    description: "Required. The views that everybody begins with.",
  },
  store: {
    type: '"local" | "session" | "cookie" | RememberedStore',
    default: '"local"',
    description: "Where to keep them, as in useRemembered.",
  },
};

const stored: PropDocs<UseStoredTableOptions> = {
  storageKey: {
    type: "string",
    description: "Required. Where it is stored in this browser. Another one for each table.",
  },
  slices: {
    type: "readonly TableViewSlice[]",
    default: '["hidden", "order", "pinned", "widths", "pageSize"]',
    description: "The parts of the table that are kept.",
  },
  store: {
    type: '"local" | "session" | "cookie" | RememberedStore',
    default: '"local"',
    description: "Where to keep them, as in useRemembered.",
  },
};

export default {
  kind: "component",
  id: "data-table-views",
  title: "Data Table Views",
  description: "Named views of a table: a set of filters, sorting and columns to come back to.",
  category: "data-display",
  keywords: [
    "saved views",
    "saved filters",
    "segments",
    "presets",
    "bookmarks",
    "table tabs",
    "column settings",
    "remember table",
  ],
  imports: ["DataTableViews", "useDataTable", "useSavedViews"],
  usage:
    'const columns = [\n  { id: "customer", header: "Customer" },\n  { id: "status", header: "Status", filter: "choice" as const },\n];\nconst defaults = [\n  { id: "all", name: "All", locked: true, state: { filters: [] } },\n  {\n    id: "late",\n    name: "Late",\n    state: { filters: [{ id: "late", field: "status", operator: "is", value: ["late"] }] },\n  },\n];\n\nexport function Orders({ orders }: { orders: { id: string; customer: string; status: string }[] }) {\n  const views = useSavedViews({ storageKey: "order-views", defaults });\n  const table = useDataTable({ rows: orders, columns, getRowId: (order) => order.id });\n\n  // Below it goes your table, which draws table.pageRows.\n  return <DataTableViews table={table} {...views} />;\n}',
  clientUsage: true,
  examples: [
    "data-table-views-tabs",
    "data-table-views-menu",
    "data-table-views-in-the-address",
    "data-table-views-as-left",
  ],
  exampleTitles: {
    "data-table-views-tabs": "Fixed views and one's own",
    "data-table-views-menu": "Many views in a menu",
    "data-table-views-in-the-address": "A view as a link to share",
    "data-table-views-as-left": "A table as it was left",
  },
  notes: [
    {
      id: "what-a-view-sets",
      title: "What a view sets",
      text: "Only the parts its `state` names. A view that shows everything therefore says `filters: []`: with an empty `state` it would leave the filters of the last view on. Write views and columns outside the component, or keep them with `useMemo`.",
      code: 'const views: TableView[] = [\n  { id: "all", name: "All", state: { filters: [], sort: [] } },\n  { id: "newest", name: "Newest", state: { filters: [], sort: [{ column: "date", direction: "descending" }] } },\n];',
    },
    {
      id: "changes",
      title: "Changed views",
      text: "When the table differs from its view, a dot says so, and people save, save as new or undo. Picking another view loses nothing: the changes are there again when they come back, until the page is loaded anew. A column that is gone from your table is no change, and the view still opens.",
    },
    {
      id: "handlers",
      title: "Who may do what",
      text: "What has no handler isn't offered. Without any, the views are fixed. A `locked` view can't be saved, renamed or deleted, but its changes can become a view of one's own.",
    },
    {
      id: "a-server",
      title: "Views on a server",
      text: "`useSavedViews` keeps them in this browser alone. For a team, write the handlers yourself and return promises: the button waits, and when one fails the text of its error is shown and everything stays as it was.",
      code: "<DataTableViews\n  table={table}\n  views={views}\n  onCreate={async (name, state) => (await api.create({ name, state })).id}\n  onUpdate={(id, state) => api.update(id, { state })}\n/>",
    },
    {
      id: "as-it-was-left",
      title: "Without names",
      text: "When a table should only look as it was left, `useStoredTable` is enough. Spread what it returns into `useDataTable`. It keeps the columns and the page size, but no search or filter: rows that are missing for a forgotten reason look like lost ones.",
      code: 'const table = useDataTable({\n  rows,\n  columns,\n  getRowId,\n  ...useStoredTable({ storageKey: "orders" }),\n});',
    },
  ],
  props: [
    { component: "DataTableViews", rows: { ...viewsProps, className: classNameRow } },
    { component: "TableView", rows: view },
    { component: "useSavedViews", rows: saved },
    { component: "useStoredTable", rows: stored },
    { component: "DataTableViewsLabels", rows: labels },
  ],
  variants: {
    axes: {
      display: ["tabs", "menu"],
      size: ["sm", "md", "lg"],
      state: ["saved", "changed", "locked"],
    },
  },
  accessibility:
    'The views look like tabs but are a radio group named "Views", since no panel belongs to each: one Tab stop, and the arrow keys pick. Views without room are in a menu behind "3 more", and the current one always stays in the row. The dot is read as "changed" and the lock as "locked". The options of the current view open with the button beside it, Shift+F10 or a right click. After a view is saved, undone, renamed or deleted the focus is on the current one, and an error is announced at once.',
  size: {
    limit: 5400,
    why: "It draws the views in two ways, asks for names and before deleting, tells changes from no changes, and has the two hooks that keep views and tables in the browser.",
  },
  variables: [
    {
      name: "--glowyx-data-table-views-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line under the view that is shown.",
      part: "data-table-views-tab",
    },
  ],
} as const satisfies Item;
