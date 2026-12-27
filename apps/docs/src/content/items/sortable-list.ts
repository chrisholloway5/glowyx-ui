import type {
  SortableGroupOwnProps,
  SortableItemOwnProps,
  SortableListLabels,
  SortableListOwnProps,
  SortableOptions,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const shared: PropDocs<SortableOptions> = {
  getItemLabel: {
    type: "(id: string) => string",
    description:
      "What people call an item. It names the handle, Reorder Tea, and is said after a move. Default: the id.",
  },
  orientation: {
    type: '"vertical" | "horizontal" | "grid"',
    default: '"vertical"',
    description:
      "Which way the items follow each other. A horizontal list scrolls when it is too long, a grid wraps.",
  },
  handle: {
    type: '"handle" | "item"',
    default: '"handle"',
    description:
      "What a pointer takes hold of. With item it is the whole item: a finger rests on it for a moment first, so that it can still scroll. The handle stays for the menu and the keyboard, and shows under the pointer and with the focus.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing can be moved, and nothing is sent with a form.",
  },
  isItemDisabled: {
    type: "(id: string) => boolean",
    description: "An item for which this is true keeps its place, and the others go round it.",
  },
  onReorder: {
    type: "(move: { item, from, to }) => void",
    description:
      "Called once for each move, after onValueChange. from and to are { group, index }: the list's id and the place in it, from 0.",
  },
  labels: {
    type: "Partial<SortableListLabels>",
    description: "The words, for another language.",
  },
};

const list: PropDocs<SortableListOwnProps> = {
  value: {
    type: "readonly string[]",
    description:
      "The ids in order. Use it with onValueChange. In a SortableGroup the group holds it.",
  },
  defaultValue: {
    type: "readonly string[]",
    description: "The order at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value: string[]) => void",
    description: "Called with the new order once an item is let go, not on every step.",
  },
  label: {
    type: "string",
    description:
      "What the list holds, for screen readers. In a SortableGroup the menu says it, too: Move to Later. Required.",
  },
  children: {
    type: "(id: string, index: number) => ReactNode",
    description: "Draws an item: a SortableItem with this id as its value. Required.",
  },
  id: { type: "string", description: "The list's name in the value of its SortableGroup." },
  variant: {
    type: '"lines" | "separated" | "tiles"',
    default: '"lines", in a grid "tiles"',
    description: "Joined rows, rows with space between them, or tiles for a grid.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The room in a row, and its handle: 24, 32 or 36px.",
  },
  numbered: {
    type: "boolean",
    default: "false",
    description: "Shows the place of each item, from 1.",
  },
  empty: {
    type: "ReactNode",
    description: "Shown while there is nothing in the list, such as Drop a task here.",
  },
  name: {
    type: "string",
    description: "Sends the ids with the form, one entry for each, in order.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  ...shared,
};

const item: PropDocs<SortableItemOwnProps> = {
  value: { type: "string", description: "The id of the item, as in the list's value. Required." },
};

const group: PropDocs<SortableGroupOwnProps> = {
  value: {
    type: "Record<string, readonly string[]>",
    description: "The ids in each list, by the list's id. Use it with onValueChange.",
  },
  defaultValue: {
    type: "Record<string, readonly string[]>",
    description: "The lists at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value: Record<string, string[]>) => void",
    description: "Called with all lists once an item is let go.",
  },
  canMove: {
    type: "(item: string, from: string, to: string) => boolean",
    description:
      "Whether an item may go from one list to another. Default: everywhere. A list that doesn't take an item isn't in its menu.",
  },
  ...shared,
};

const labels: PropDocs<SortableListLabels> = {
  handle: {
    type: "(item: string) => string",
    default: '"Reorder Tea"',
    description: "Names a handle.",
  },
  up: { type: "string", default: '"Move up"', description: "In the menu of a vertical list." },
  down: { type: "string", default: '"Move down"', description: "In the menu of a vertical list." },
  earlier: {
    type: "string",
    default: '"Move earlier"',
    description: "Instead of up in a row or a grid.",
  },
  later: {
    type: "string",
    default: '"Move later"',
    description: "Instead of down in a row or a grid.",
  },
  toStart: { type: "string", default: '"Move to the start"', description: "In the menu." },
  toEnd: { type: "string", default: '"Move to the end"', description: "In the menu." },
  toGroup: {
    type: "(list: string) => string",
    default: '"Move to Later"',
    description: "In the menu, for each other list of a SortableGroup.",
  },
  moved: {
    type: "(move: { item; position; count; group }) => string",
    default: '"Tea, moved to position 2 of 5 in Later"',
    description:
      "What screen readers say after a move. group is undefined when there is only one list.",
  },
  fixed: {
    type: "string",
    default: '"Stays in place"',
    description: "Said of an item that keeps its place, instead of its handle.",
  },
  interrupted: {
    type: "(item: string) => string",
    default: '"The list has changed, so Tea was not moved"',
    description: "Said when the list becomes another one during a drag, which ends it.",
  },
};

export default {
  kind: "component",
  id: "sortable-list",
  title: "Sortable List",
  description: "A list people put in order by dragging, by a menu or with the keyboard.",
  category: "data-display",
  keywords: [
    "drag and drop",
    "reorder",
    "sortable",
    "drag handle",
    "ranking",
    "dnd",
    "move between lists",
  ],
  imports: ["SortableList", "SortableItem", "SortableHandle"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Stops() {
  const [stops, setStops] = useState(["Lisbon", "Porto", "Coimbra"]);

  return (
    <SortableList label="Stops" value={stops} onValueChange={setStops}>
      {(stop) => (
        <SortableItem value={stop}>
          <SortableHandle />
          {stop}
        </SortableItem>
      )}
    </SortableList>
  );
}`,
  clientUsage: true,
  size: {
    limit: 5200,
    why: "One list and several, items that stay put, the gap that opens, the numbers and the form are all in the one component.",
  },
  examples: [
    "sortable-list-basic",
    "sortable-list-numbered",
    "sortable-list-tiles",
    "sortable-list-in-a-form",
    "sortable-list-fixed-first",
    "sortable-list-two-lists",
  ],
  exampleTitles: {
    "sortable-list-numbered": "A ranking, dragged by the whole item",
    "sortable-list-in-a-form": "In a form",
    "sortable-list-fixed-first": "An item that stays",
    "sortable-list-two-lists": "Between two lists",
  },
  notes: [
    {
      id: "ids",
      title: "The value is a list of ids",
      text: "Keep your items by id and give the list only the ids. They have to be unique, across all lists of a SortableGroup. The element itself moves within a list, so what is typed or played in an item goes on. In another list it is a new element: keep what it holds in your own state.",
    },
    {
      id: "server",
      title: "Saving the order",
      text: "The order changes once an item is let go, so your server hears of each move once. `onReorder` says what moved: send that, or the whole `value`. If saving fails, set the old value again. For an undo, move the item from `to` back to `from`.",
    },
    {
      id: "group",
      title: "Several lists",
      text: "Put them in a SortableGroup. The group has the `value`, `onValueChange`, `getItemLabel`, `orientation`, `handle`, `disabled`, `isItemDisabled`, `onReorder` and `labels` for all of them, and these do nothing on a list inside it. Each list has an `id`, which is its key in the value, and a `label`. A list in the value that isn't on the page keeps its items and takes no others.",
    },
    {
      id: "tile-width",
      title: "The width of tiles",
      text: "A grid puts as many tiles in a row as fit, each at least 7rem wide. Set `--glowyx-sortable-list-tile` for another width. Tiles should have one size: a tile finds its place by the nearest centre.",
      code: '<SortableList orientation="grid" className="[--glowyx-sortable-list-tile:6rem]" … />',
    },
    {
      id: "handle",
      title: "Keep the handle",
      text: 'Also with `handle="item"`: not everybody can drag, and the menu and the keys belong to the handle. Where nothing hovers, as on a phone, it always shows.',
    },
  ],
  props: [
    {
      component: "SortableList",
      rows: list,
      inherits: {
        text: "className, ref and any other attribute of a div go to the element around the list, aria-labelledby and aria-describedby to the list. In a Field, a list with a name takes the label, the description and disabled from there. See",
        label: "Field",
        href: "/docs/components/field/",
      },
    },
    { component: "SortableItem", rows: item },
    { component: "SortableGroup", rows: group },
    { component: "SortableListLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["lines", "separated", "tiles"],
      orientation: ["vertical", "horizontal", "grid"],
      handle: ["handle", "item"],
      size: ["sm", "md", "lg"],
      state: ["default", "disabled"],
    },
    except: [
      {
        when: { variant: ["tiles"], orientation: ["vertical", "horizontal"] },
        why: "Tiles are for a grid.",
      },
      {
        when: { variant: ["lines", "separated"], orientation: ["grid"] },
        why: "A grid is made of tiles.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the handle of each item." },
    { keys: "Enter, Space", action: "On a handle: opens the menu with the places it can go to." },
    {
      keys: "Alt + Arrow up, Alt + Arrow down",
      action:
        "On a handle: moves the item at once. In a grid by a row. In a horizontal list to the list before or after it in a SortableGroup.",
    },
    {
      keys: "Alt + Arrow left, Alt + Arrow right",
      action:
        "In a horizontal list or a grid: moves the item by one place. In a vertical list to the list before or after it in a SortableGroup, but by one place where an item that stays put stands between others.",
    },
    { keys: "Escape", action: "During a drag: puts the item back." },
  ],
  accessibility:
    "A real list with buttons, so a screen reader says how many items there are. Each handle is named after its item and opens a menu with every place the item can go to: nobody has to drag. After a move the place is said, moved to position 2 of 5, and the handle keeps the focus. The handle of an only item is marked as disabled and keeps the focus. An item that stays put says so in place of its handle. Handles are at least 24px.",
  motion:
    "The others make room over 200 ms, and an item that is let go glides to its place. With reduced motion both happen at once.",
  variables: [
    {
      name: "--glowyx-sortable-list-gap",
      default: "0.5rem",
      description: "The space between two items that don't touch.",
      part: "sortable-list-items",
    },
    {
      name: "--glowyx-sortable-list-height",
      default: "2.5rem",
      description: "The least height of a row.",
      part: "sortable-item",
    },
    {
      name: "--glowyx-sortable-list-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of an item, or of the whole list where its items touch.",
      part: "sortable-item",
    },
  ],
} as const satisfies Item;
