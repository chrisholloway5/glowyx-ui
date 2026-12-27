import type {
  RecordPanelHeaderOwnProps,
  RecordPanelLabels,
  RecordPanelModel,
  RecordPanelOwnProps,
  UseRecordPanelOptions,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseRecordPanelOptions<unknown>> = {
  table: { type: "DataTableModel<Row>", description: "What useDataTable gives." },
  value: {
    type: "string | null",
    description:
      "The id of the record that is open, null for none. Use with onValueChange to control it, such as from your router.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The record that is open at first, such as the one that the address names.",
  },
  onValueChange: {
    type: "(id: string | null, details: RecordPanelChangeDetails) => void",
    description:
      'Called with the id of another record, or null. details.reason is "row-press", "next-press", "previous-press", "close-press", "escape-key", "outside-press", "swipe", "history", "record-deleted" or "imperative-action", and details.event the event behind it.',
  },
  load: {
    type: "(id: string, { signal }) => Promise<Row | null | undefined>",
    description:
      "Fetches the whole record when its row holds only a part. Return nothing for one that doesn't exist. The signal is aborted when somebody goes on to another.",
  },
  href: {
    type: "(id: string | null) => string",
    description:
      "The address of a record, and with null that of the list. Each row is then a link, the address follows, and the browser's Back closes the panel.",
  },
  canLeave: {
    type: "(details: RecordPanelChangeDetails) => boolean | Promise<boolean>",
    description:
      "Asked before another record takes the place of the open one, or none. false keeps it. It may ask people and answer later.",
  },
};

const model: PropDocs<RecordPanelModel<unknown>> = {
  value: { type: "string | null", description: "The id of the record that is open." },
  record: {
    type: "Row | undefined",
    description: "The record as far as it is known: all of it, or its row until load has answered.",
  },
  shown: {
    type: "{ id, record } | undefined",
    description:
      "What stands in the panel: the open record, or the one before while this one loads.",
  },
  status: {
    type: '"closed" | "loading" | "ready" | "error" | "not-found"',
    description: "How far it is.",
  },
  error: { type: "unknown", description: "What load failed with." },
  isInList: {
    type: "boolean",
    description:
      "false when a filter, a search or another page has taken its row out of the table.",
  },
  position: { type: "number | undefined", description: "Its place in the list, from 1." },
  count: { type: "number | undefined", description: "How many records the list has." },
  canPrevious: { type: "boolean", description: "Whether there is one before it." },
  canNext: { type: "boolean", description: "Whether there is one after it." },
  previous: {
    type: "(event?: Event) => void",
    description: "Opens the one before it, and turns the page of the table for it.",
  },
  next: { type: "(event?: Event) => void", description: "Opens the one after it." },
  open: { type: "(id: string) => void", description: "Opens a record." },
  close: { type: "() => void", description: "Closes the panel." },
  reload: {
    type: "() => void",
    description: "Calls load once more, such as after a change. What is there stays until then.",
  },
  feature: {
    type: "TableFeature<Row>",
    description:
      "For the features of the DataTable: a press on a row opens it, and the open one is marked.",
  },
  findRow: {
    type: "() => HTMLElement | null",
    description: "What names the record in the table, or the row that took its place.",
  },
  arrival: {
    type: "RecordPanelChangeDetails | null",
    description: "How the record came that is there now. A new object each time.",
  },
};

const panel: PropDocs<RecordPanelOwnProps<unknown>> = {
  panel: { type: "RecordPanelModel<Row>", description: "What useRecordPanel gives." },
  title: {
    type: "(record: Row) => ReactNode",
    description: "Names the record. While the whole of it loads, it gets the row.",
  },
  children: {
    type: "(record: Row) => ReactNode",
    description: "Draws the record: a RecordPanelBody, and a RecordPanelFooter for its buttons.",
  },
  header: {
    type: "ReactNode",
    default: "<RecordPanelHeader />",
    description: "Stands above it: a RecordPanelHeader with more in it, or a header of your own.",
  },
  mode: {
    type: '"auto" | "beside" | "over"',
    default: '"auto"',
    description:
      "beside takes room next to the table, over is a drawer. auto is beside while the element around it is as wide as besideFrom.",
  },
  besideFrom: {
    type: "number",
    default: "60",
    description: "In rem, how wide the element around it has to be for the two side by side.",
  },
  side: {
    type: '"start" | "end"',
    default: '"end"',
    description: "The side it stands on, in the reading direction.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "20, 26 or 34rem wide. As a drawer it takes all of a phone.",
  },
  resizable: {
    type: "boolean",
    default: "false",
    description: "Lets people move its inner edge, by dragging or with the arrow keys.",
  },
  width: {
    type: "number",
    description: "The width of a resizable one, in px. Use with onWidthChange to control it.",
  },
  defaultWidth: {
    type: "number",
    default: "that of size",
    description: "The width it begins with, in px.",
  },
  minWidth: { type: "number", default: "280", description: "How narrow it gets, in px." },
  maxWidth: {
    type: "number",
    default: "960",
    description: "How wide it gets, in px. 20rem are always left to the table.",
  },
  onWidthChange: {
    type: "(width: number) => void",
    description: "Called with the width that a drag ends with, and with that of every key.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "The level of its title.",
  },
  labels: {
    type: "Partial<RecordPanelLabels>",
    description: "The words, for another language. They are listed below.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of its numbers.",
  },
};

const header: PropDocs<RecordPanelHeaderOwnProps> = {
  children: {
    type: "ReactNode",
    description: "What stands between the title and the arrows, such as a menu.",
  },
  nav: {
    type: "boolean",
    default: "true",
    description: "false leaves the arrows and the place in the list out.",
  },
};

const labels: PropDocs<RecordPanelLabels> = {
  previous: { type: "string", default: '"Previous record"', description: "The first arrow." },
  next: { type: "string", default: '"Next record"', description: "The second arrow." },
  close: { type: "string", default: '"Close"', description: "The cross." },
  position: {
    type: "(position: string, count: string | undefined) => string",
    default: '"3 of 25"',
    description: "Its place in the list. count is only there when it is known.",
  },
  untitled: {
    type: "string",
    default: '"Record"',
    description: "The title while nothing is known of the record.",
  },
  loading: { type: "string", default: '"Loading"', description: "Said while the first one loads." },
  failed: {
    type: "string",
    default: '"This record couldn\'t be loaded."',
    description: "Stands there after an error.",
  },
  retry: { type: "string", default: '"Try again"', description: "The button beside it." },
  notFound: {
    type: "string",
    default: '"This record can\'t be found. It may have been deleted."',
    description: "Stands there when no row has the id, or load gave nothing.",
  },
  notInList: {
    type: "string",
    default: '"This record isn\'t in the list as you see it now."',
    description: "Stands there when a filter or another page hides its row.",
  },
  resize: {
    type: "string",
    default: '"Change width"',
    description: "The name of the edge that changes the width.",
  },
};

export default {
  kind: "component",
  id: "record-panel",
  title: "Record Panel",
  description:
    "Opens one row of a table beside the list, with the next and the previous one a press away.",
  category: "data-display",
  keywords: [
    "side panel",
    "detail panel",
    "row details",
    "peek",
    "inspector",
    "master detail",
    "crud",
  ],
  imports: ["DataTable", "RecordPanel", "RecordPanelBody", "useDataTable", "useRecordPanel"],
  usage:
    'const columns = [\n  { id: "name", header: "Room", rowHeader: true },\n  { id: "seats", header: "Seats", align: "end" as const },\n];\n\nexport function Rooms({ rooms }: { rooms: { id: string; name: string; seats: number }[] }) {\n  const table = useDataTable({ rows: rooms, columns, getRowId: (room) => room.id });\n  const panel = useRecordPanel({ table });\n\n  return (\n    <div className="flex">\n      <DataTable table={table} label="Rooms" features={[panel.feature]} />\n      <RecordPanel panel={panel} title={(room) => room.name}>\n        {(room) => <RecordPanelBody>Seats {room.seats} people.</RecordPanelBody>}\n      </RecordPanel>\n    </div>\n  );\n}',
  clientUsage: true,
  examples: [
    "record-panel-order",
    "record-panel-edit",
    "record-panel-address",
    "record-panel-loaded",
  ],
  exampleTitles: {
    "record-panel-order": "An order beside the list",
    "record-panel-edit": "A form that asks before it is left",
    "record-panel-address": "Each record with an address",
    "record-panel-loaded": "Pages and records from a server",
  },
  notes: [
    {
      id: "where",
      title: "Where it goes",
      text: "Put it after the table in a row, `flex`. It looks at the width of that row: from 60rem on it stands beside the table, which stays in use, and below that it is a drawer over it. `besideFrom` changes where that is. It keeps in view while the page scrolls. DataTableCards takes the same `features`, so a record opens from a card too. For a list that isn't a DataTable there is ListDetail.",
    },
    {
      id: "next",
      title: "What comes next",
      text: "The arrows follow the table as it is sorted and filtered, and turn its page at the end of one. A row that a filter takes away stays in the panel, with a note, and the next one is the row that took its place: so people can work through a list whose rows leave it as they are done.",
    },
    {
      id: "deleted",
      title: "When the record is deleted",
      text: "With all rows in the browser the panel closes as soon as the row is gone, and the focus goes to the row that took its place. A server gives one page, and a row that isn't on it may be on another: there, call `panel.close()` after you have deleted it.",
    },
    {
      id: "unsaved",
      title: "Changes that aren't saved",
      text: "`canLeave` is asked before every other row, arrow, Escape, press beside the drawer and step back. Return `false` to stay, or what `confirm` gives. A tablet that is turned keeps the panel as it is, so nothing typed is lost. For other links and for closing the tab there is `useLeaveGuard`. With `href` the rows are links too: let them through with its `allow`, as `canLeave` asks about them, or people are asked twice.",
      code: 'const panel = useRecordPanel({\n  table,\n  canLeave: () => !isDirty || confirm({ title: "Leave without saving?", action: "Leave" }),\n});',
    },
    {
      id: "address",
      title: "A record with an address",
      text: "With `href` each row is a real link, so that it can be opened in another tab and shared. Opening a record adds one entry to the browser's history and the arrows add none: Back leads to the list. If your router draws the pages itself, leave `href` out, set `value` from the route and navigate in `onValueChange`.",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: it is source code to show
      code: 'const panel = useRecordPanel({\n  table,\n  defaultValue: params.id ?? null,\n  href: (id) => (id === null ? "/orders" : `/orders/${id}`),\n});',
    },
    {
      id: "loading",
      title: "More than the row holds",
      text: "The title is there at once, from the row. What was open stays, dimmed and out of reach, until the new record comes. An answer that comes too late is dropped, and of several steps in quick succession only the last record is fetched. After a change call `panel.reload()`.",
    },
  ],
  props: [
    { component: "useRecordPanel", rows: options },
    { component: "What it returns", rows: model },
    {
      component: "RecordPanel",
      rows: panel,
      inherits: {
        text: "Its other props go to the panel. When it lies over the table, it is a",
        label: "Drawer",
        href: "/docs/components/drawer/",
      },
    },
    { component: "RecordPanelHeader", rows: header, inherits: renderNote("div") },
    { component: "labels", rows: labels },
  ],
  // The look of `over` is Drawer's, and those of a whole table can't be open at once.
  variants: {
    axes: {
      side: ["end", "start"],
      size: ["sm", "md", "lg"],
      state: ["ready", "loading", "error", "not-found", "not-in-list"],
    },
    except: [
      {
        when: { side: ["start"], state: ["loading", "error", "not-found", "not-in-list"] },
        why: "Drawn at the end: what stands in it is the same on both sides.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter", action: "On the name of a row, opens it. The focus goes to its title." },
    { keys: "Escape", action: "In the panel, closes it. The focus goes back to the row." },
    { keys: "Tab", action: "Goes on through the panel. Beside the table it isn't held there." },
    {
      keys: "Left and Right",
      action: "On the edge of a resizable one, change its width. With Shift in larger steps.",
    },
  ],
  accessibility:
    "Beside the table it is a region named by the record's title, and no dialog; over it, a modal dialog. The open row has aria-current. Opening a row moves the focus to the title, and closing brings it back to the row, or to the one that took its place. The arrows keep the focus, so the new title and its place are said politely, once. At the ends of the list an arrow is disabled and still has the focus. While a record loads, the one before it can't be reached.",
  motion:
    "What is there dims over 150 ms while the next record loads, and not at all when that comes quickly. The drawer slides in. With reduced motion both happen at once.",
  size: {
    limit: 4900,
    why: "Two frames, beside the table and over it, with five states, the arrows and an edge that people drag.",
  },
  variables: [
    {
      name: "--glowyx-record-panel-width",
      default: "26rem",
      description: "How wide the panel is beside the table, in place of its size.",
      part: "record-panel",
    },
    {
      name: "--glowyx-record-panel-pad",
      default: "1.25rem",
      description: "The room at both sides of what stands in it.",
      part: [
        "record-panel-header",
        "record-panel-body",
        "record-panel-footer",
        "record-panel-note",
        "record-panel-error",
        "record-panel-loading",
        "record-panel-missing",
      ],
    },
  ],
} as const satisfies Item;
