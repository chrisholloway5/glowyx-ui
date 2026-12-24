import type {
  DataTableActionsOwnProps,
  DataTableRefreshOwnProps,
  DataTableSearchOwnProps,
  DataTableToolbarOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const toolbarProps: PropDocs<DataTableToolbarOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The height of the search and the buttons: 32, 40 or 44px. Give it the size of your table. Buttons outside of DataTableActions need their own.",
  },
  sticky: {
    type: "boolean",
    default: "false",
    description:
      'Keeps it in sight while the page or the box around it scrolls. A table with stickyHeader="page" after it then sticks below it.',
  },
};

const searchProps: PropDocs<DataTableSearchOwnProps> = {
  table: {
    type: "UseDataTableReturn",
    description: "What useDataTable returns. The search it holds is then the one of this field.",
  },
  value: {
    type: "string",
    description: "What is searched for, without a table. Use with onValueChange.",
  },
  defaultValue: {
    type: "string",
    default: '""',
    description: "What is searched for at the start, when nobody holds it.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description:
      "Called with what to search for, without spaces around it: after delay, on Enter, or when the field is emptied.",
  },
  delay: {
    type: "number",
    default: "200",
    description:
      "How long people have to stop typing until it searches, in milliseconds. 0 waits for Enter.",
  },
  label: { type: "string", default: '"Search"', description: "The name of the field." },
  placeholder: {
    type: "string",
    default: "label",
    description: "What stands in the field while it is empty.",
  },
  collapsible: {
    type: "boolean",
    default: "false",
    description:
      "Shows only a button with a magnifier until it is pressed. It folds up again when it is left empty.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: "the toolbar's",
    description: "The height: 32, 40 or 44px.",
  },
  className: { type: "string", description: "Styles the element around the field." },
};

const actionsProps: PropDocs<DataTableActionsOwnProps> = {
  children: {
    type: "ReactNode",
    description:
      "The buttons. Those that have no room go into a menu, the last one first and a primary one last. Only a Button, an IconButton, a link and what has an onClick can go there.",
  },
  max: {
    type: "number",
    description:
      "The most that are shown, however much room there is. The others are always in the menu.",
  },
  moreLabel: {
    type: "string",
    default: '"More actions"',
    description: "The name of the button that opens the menu.",
  },
};

const refreshProps: PropDocs<DataTableRefreshOwnProps> = {
  onRefresh: {
    type: "() => void | Promise<void>",
    description:
      "Required. Loads the rows again. Until the promise that it returns has settled, the button spins.",
  },
  refreshing: {
    type: "boolean",
    description: "Whether they are loading now, when something else knows it.",
  },
  updatedAt: {
    type: "string | number | Date | null",
    description:
      "When the rows were loaded. It stands beside the button while the bar is 768px wide or more.",
  },
  label: { type: "string", default: '"Refresh"', description: "The name of the button." },
  updatedLabel: {
    type: "(time: ReactNode) => ReactNode",
    description: "The words around the time. Default: Updated 2 minutes ago.",
  },
  refreshedLabel: {
    type: "string",
    default: '"Refreshed"',
    description: "What screen readers hear when the rows that people asked for are there.",
  },
  className: {
    type: "string",
    description: "Styles the element around the time and the button.",
  },
};

export default {
  kind: "component",
  id: "data-table-toolbar",
  title: "Data Table Toolbar",
  description:
    "The bar above a table: search, filters, view options and actions, folding on phones.",
  category: "data-display",
  keywords: [
    "table search",
    "table filters",
    "table actions",
    "grid toolbar",
    "action bar",
    "refresh button",
    "overflow menu",
  ],
  imports: ["DataTableToolbar", "DataTableSearch"],
  usage:
    '<DataTableToolbar>\n  <DataTableSearch label="Search rooms" onValueChange={(search) => console.log(search)} />\n</DataTableToolbar>',
  clientUsage: true,
  examples: [
    "data-table-toolbar-full",
    "data-table-toolbar-search-only",
    "data-table-toolbar-many-actions",
    "data-table-toolbar-sticky",
  ],
  exampleTitles: {
    "data-table-toolbar-full": "Search, filters, columns and buttons",
    "data-table-toolbar-search-only": "Only a search",
    "data-table-toolbar-many-actions": "Buttons that fold into a menu",
    "data-table-toolbar-sticky": "In sight while the rows scroll",
  },
  notes: [
    {
      id: "layout",
      title: "What goes where",
      text: "Put the search first, then filters and the choice of columns, and the buttons last in a DataTableActions. The bar goes by its own width: below 576px the search has a line of its own and the rest stands under it, unless that is a single button with room beside it.",
      code: '<DataTableToolbar>\n  <DataTableSearch table={table} label="Search rooms" />\n  <RoomFilters />\n  <DataTableActions>\n    <Button variant="outline" onClick={exportRows}>Export</Button>\n    <Button onClick={addRoom}>New room</Button>\n  </DataTableActions>\n</DataTableToolbar>',
    },
    {
      id: "folding",
      title: "What folds",
      text: "A folded Button keeps its icon, its words, its `onClick`, and whether it is disabled or loading. What opens something of its own, submits a form or is a component without an `onClick` stays in the row. Give the buttons straight to DataTableActions and not inside a fragment, which would count as one.",
    },
    {
      id: "own-search",
      title: "A search on your server",
      text: "Without `useDataTable`, hold the search yourself with `value` and `onValueChange`. Letters never get lost, however late the value comes back. Pass `loading` while the answer is on its way, and set the value to an empty string to clear the field.",
      code: "<DataTableSearch value={query} onValueChange={setQuery} loading={isLoading} />",
    },
    {
      id: "sticky",
      title: "Below a header of your page",
      text: "A `sticky` toolbar stops at `--glowyx-inset-top`, which `useEdgeInset` writes for a bar at the top of your page. The table has to follow it in the same element. It learns the height of the toolbar by itself, also when that wraps.",
    },
  ],
  props: [
    { component: "DataTableToolbar", rows: toolbarProps, inherits: partsNote },
    {
      component: "DataTableSearch",
      rows: searchProps,
      inherits: {
        text: "Its other props go to a Search Field, shortcut and loading among them. See",
        label: "Search Field",
        href: "/docs/components/search-field/",
      },
    },
    { component: "DataTableActions", rows: actionsProps, inherits: partsNote },
    {
      component: "DataTableRefresh",
      rows: refreshProps,
      inherits: {
        text: "Its other props go to an Icon Button. See",
        label: "Icon Button",
        href: "/docs/components/icon-button/",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      search: ["open", "collapsible", "none"],
      state: ["default", "searching", "refreshing", "sticky"],
    },
    except: [
      { when: { search: ["none"], state: ["searching"] }, why: "There is nothing to search with." },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Through the search, the filters and the buttons." },
    { keys: "Enter", action: "In the search, searches at once." },
    {
      keys: "Escape",
      action: "Empties the search. In an empty one that can fold up, folds it.",
    },
    {
      keys: "Your shortcut",
      action: "Goes to the search from anywhere on the page, except from a field.",
    },
  ],
  accessibility:
    "The search is a landmark, and its field has a name. The bar is no toolbar for screen readers: Tab goes through what is in it, as people expect beside a text field. Buttons that have no room are out of reach in the row and in the menu with the same names, and the focus goes along with them. While the rows load again, the button keeps the focus and its name, and Refreshed is said once, politely, but only to people who pressed it. How many rows were found is for the table to say.",
  motion: "Nothing moves but the spinners. With reduced motion they stand still or fade.",
  size: {
    limit: 3_500,
    why: "It holds the search, the filters, the count and the buttons, and moves those without room into a menu.",
  },
} as const satisfies Item;
