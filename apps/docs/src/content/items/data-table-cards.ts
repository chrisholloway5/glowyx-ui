import type { DataTableCardsOwnProps, DataTableLayoutOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const cards: PropDocs<DataTableCardsOwnProps<unknown>> = {
  table: { type: "DataTableModel<Row>", required: true, description: "What useDataTable gives." },
  label: { type: "string", required: true, description: "Names the list for screen readers." },
  columns: {
    type: "{ title?; subtitle?; meta?; main? }",
    description:
      "Which column stands where, by its id: the title, a line below it, what stands at the end of the title's line, and the facts. Without it the column with rowHeader is the title and all others are facts.",
  },
  children: {
    type: "(row: Row, parts) => ReactNode",
    description:
      "Draws what is in a card, for one of your own. The parts are id, isSelected, select, title and actions.",
  },
  minCardWidth: {
    type: "string",
    default: '"16rem"',
    description: 'How narrow a card may get before fewer stand side by side. "100%" stacks them.',
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The space in a card and the size of its text.",
  },
  surface: {
    type: '"card" | "outline" | "lines"',
    default: '"card"',
    description:
      "A fill and a shadow, only a border, or one card for all with lines between the rows.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the titles in the page's outline.",
  },
  showSort: {
    type: "boolean",
    default: "true",
    description:
      "Puts a list above the cards that sorts them. It isn't there when no column is sortable.",
  },
  features: {
    type: "readonly TableFeature<Row>[]",
    description:
      "The same as for the DataTable. Only those that open a row count here, such as Record Panel's.",
  },
  rowHref: {
    type: "(row: Row) => string | undefined",
    description: "Where a row leads. The title holds the link, and the whole card opens it.",
  },
  renderLink: {
    type: "({ href }) => ReactElement",
    description: "Draws those links with your router's own.",
  },
  onRowAction: {
    type: "(row: Row, event) => void",
    description:
      "Called when a card is pressed, but not on a button or a field in it. With rowHref it isn't.",
  },
  rowActions: {
    type: "(row: Row) => ReactNode",
    description: "What stands at the end of a card's first line, such as a menu.",
  },
  empty: {
    type: "ReactNode",
    default: '"Nothing here yet"',
    description: "What stands in place of the cards when there are no rows at all.",
  },
  noMatches: {
    type: "ReactNode",
    default: '"Nothing matches"',
    description:
      "The same when the search or a filter hides them all. A text gets a button that clears both.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "New rows are on their way. The old ones stay, dimmed.",
  },
  loadingRows: {
    type: "number",
    default: "6",
    description: "How many grey cards stand there until the first rows come.",
  },
  error: { type: "ReactNode", description: "What went wrong, in a sentence above the cards." },
  onRetry: { type: "() => void", description: "Adds a button to the error that tries again." },
  labels: {
    type: "Partial<DataTableCardsLabels>",
    description:
      "The words, for another language: those of DataTable, and sortBy, sortOption, ascending and descending.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's own",
    description: "The language of numbers and days.",
  },
};

const layout: PropDocs<DataTableLayoutOwnProps> = {
  table: { type: "ReactNode", required: true, description: "The rows as a table: a DataTable." },
  cards: {
    type: "ReactNode",
    required: true,
    description: "The same rows as cards: a DataTableCards with the same model.",
  },
  below: {
    type: "number",
    default: "40",
    description:
      "How wide it has to be for the table, in rem. Its own width counts, and not the window's.",
  },
  initial: {
    type: '"table" | "cards"',
    default: '"table"',
    description: "What a server draws, which can't know the width.",
  },
  view: {
    type: '"auto" | "table" | "cards"',
    description: "Which one is shown, when you keep it yourself.",
  },
  defaultView: {
    type: '"auto" | "table" | "cards"',
    default: '"auto"',
    description: "What it starts with. auto goes by the width.",
  },
  onViewChange: {
    type: '(view: "table" | "cards", details) => void',
    description: "Called when somebody chooses one.",
  },
  showSwitch: {
    type: "boolean",
    default: "false",
    description: "Shows a switch above, with which people choose. Their choice holds at any width.",
  },
  children: {
    type: "ReactNode",
    description: "Stands in one line with the switch, such as a toolbar.",
  },
  labels: {
    type: "Partial<DataTableLayoutLabels>",
    description: "The words, for another language: view, table and cards.",
  },
};

export default {
  kind: "component",
  id: "data-table-cards",
  title: "Data Table Cards",
  description: "Draws the rows of a data table as cards, for phones or as a second view.",
  category: "data-display",
  keywords: [
    "responsive table",
    "mobile table",
    "card view",
    "grid view",
    "table or cards",
    "view switch",
  ],
  imports: ["DataTable", "DataTableCards", "DataTableLayout", "useDataTable"],
  usage:
    'const columns = [\n  { id: "name", header: "Room", rowHeader: true, sortable: true },\n  { id: "seats", header: "Seats", sortable: true },\n];\n\nexport function Rooms({ rooms }: { rooms: { id: string; name: string; seats: number }[] }) {\n  const table = useDataTable({ rows: rooms, columns, getRowId: (room) => room.id });\n\n  return (\n    <DataTableLayout\n      table={<DataTable table={table} label="Rooms" />}\n      cards={<DataTableCards table={table} label="Rooms" />}\n    />\n  );\n}',
  clientUsage: true,
  examples: ["data-table-cards-by-width", "data-table-cards-switch", "data-table-cards-own-card"],
  exampleTitles: {
    "data-table-cards-by-width": "Cards on a phone",
    "data-table-cards-switch": "People choose",
    "data-table-cards-own-card": "A card of your own",
  },
  // The other two open as a table, and nothing would show what the controls do.
  panel: { example: "data-table-cards-own-card" },
  notes: [
    {
      id: "one",
      title: "Only one of the two",
      text: '`DataTableLayout` has either the table or the cards in the page, never both with one hidden: that would give every checkbox twice. A server draws the one in `initial`, and the browser changes it before the first paint after it has woken up. If most of your readers come by phone, set `initial="cards"`.',
    },
    {
      id: "same",
      title: "One model for both",
      text: "Order, filters, page and ticks are held by `useDataTable`, so they are the same in both, and Data Table's toolbar, filters, pagination and bulk bar work beside either. Give both the same `features`: Record Panel opens a record from a card as well. What other features add, such as groups, is drawn by the table alone.",
    },
    {
      id: "values",
      title: "What isn't there",
      text: "A fact without a value is left out: in a table the gap has a meaning, and in a card it is only a gap. A column that reads something that isn't a property of the row needs a `value` for that.",
    },
  ],
  props: [
    { component: "DataTableCards", rows: cards, inherits: renderNote("div") },
    { component: "DataTableLayout", rows: layout, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      surface: ["card", "outline", "lines"],
      size: ["sm", "md", "lg"],
      columns: ["stack", "grid"],
      state: ["default", "selected", "loading", "empty"],
    },
    except: [
      {
        when: { surface: ["lines"], columns: ["grid"] },
        why: "With lines the rows always stand one below the other.",
      },
      {
        when: { state: ["loading", "empty"], size: ["sm", "lg"] },
        why: "Drawn at md: the size changes only the space around them.",
      },
      {
        when: { state: ["empty"], columns: ["grid"] },
        why: "Without rows there are no columns.",
      },
    ],
  },
  size: {
    limit: 5200,
    why: "Two components: cards with ticks, links, facts, their own order and all the states of a table, and the layout that changes between the two and hands the focus over.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the ticks, titles and buttons of the cards." },
    { keys: "Enter", action: "On a title that is a link or a button, opens the row." },
    { keys: "Space", action: "Ticks a card. With Shift all from the last one that was ticked." },
    {
      keys: "ArrowLeft and ArrowRight",
      action: "On the switch, change between the table and the cards.",
    },
  ],
  accessibility:
    "The cards are a list. Each is an article named by its title, and its facts are names with their values. A state beside the title has its column's name before it for screen readers. The switch is a radio group. When the width changes the one for the other while the focus is in a row, the focus goes to the same place of the same row. From a heading or the sort list it goes to the first thing of the other view, and a menu that is open closes with the focus on its button.",
  motion:
    "Only the colour of a card fades as it is chosen. With reduced motion it changes at once.",
} as const satisfies Item;
