import type {
  DragOrderGroup,
  DragOrderLabels,
  DragOrderMove,
  DragOrderOptions,
  UseDragOrderReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<DragOrderOptions> = {
  groups: {
    type: "readonly DragOrderGroup[]",
    description: "The lists, in the order in which they stand on the page. One is enough.",
  },
  itemLabel: {
    type: "(item: string) => string",
    description: "What people call an item. It names the handle, and is said after a move.",
  },
  onMove: {
    type: "(move: DragOrderMove) => void",
    description:
      "Called once for each move, when it is done: a drop, a key or an entry of the menu. Change your data here. An item whose place stays the same glides back.",
  },
  orientation: {
    type: '"vertical" | "horizontal" | "grid"',
    default: '"vertical"',
    description:
      "Which way the items of a group follow each other. grid is for tiles of one size that wrap.",
  },
  grab: {
    type: '"handle" | "item"',
    default: '"handle"',
    description:
      "What a pointer takes hold of: only the handle, or the whole item. A finger has to rest on an item for a moment, so that it can still scroll. A handle drags at once either way.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing can be moved, and the handles are disabled. Breaks a drag off.",
  },
  labels: {
    type: "Partial<DragOrderLabels>",
    description: "The words, for another language. Those by default are exported as moveMessages.",
  },
};

const group: PropDocs<DragOrderGroup> = {
  id: { type: "string", description: "The group's id." },
  items: {
    type: "readonly string[]",
    description: "The ids of its items, in order. An id may be in one group only.",
  },
  label: {
    type: "string",
    description: "What people call the group. Needed once there are two.",
  },
  accepts: {
    type: "(item: string, from: string) => boolean",
    description:
      "Whether the group takes an item of another group. Without it, it takes any. A group that doesn't is never offered.",
  },
};

const move: PropDocs<DragOrderMove> = {
  item: { type: "string", description: "The item's id." },
  from: { type: "{ group: string; index: number }", description: "Where it stood." },
  to: {
    type: "{ group: string; index: number }",
    description:
      "Where it will stand. The index counts without the item, so it is its index afterwards.",
  },
};

const labels: PropDocs<DragOrderLabels> = {
  handle: {
    type: "(item: string) => string",
    default: '"Move Tent"',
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
    type: "(group: string) => string",
    default: '"Move to In the bag"',
    description: "In the menu, for each other group.",
  },
  moved: {
    type: "(move: { item; position; count; group }) => string",
    default: '"Tent, moved to position 2 of 5 in In the bag"',
    description:
      "What screen readers say after a move. group is undefined when there is only one group.",
  },
};

const returned: PropDocs<UseDragOrderReturn> = {
  groupProps: {
    type: "(id: string) => { ref, data-over }",
    description:
      "For the element around the items of a group. data-over is there while an item is over it.",
  },
  itemProps: {
    type: "(item: string) => { ref, data-dragging, … }",
    description:
      "For each item. data-dragging is there while it is being dragged. Its transform belongs to the hook.",
  },
  handleProps: {
    type: "(item: string) => { ref, aria-label, … }",
    description:
      "For a button in the item. It drags, takes the keys, and opens the menu when it is a menu's trigger.",
  },
  moves: {
    type: "(item: string) => { key: string; label: string; run: () => void }[]",
    description: "The moves that are possible for an item now, for a menu.",
  },
  region: {
    type: "ReactNode",
    description: "Can't be seen: it tells screen readers of a move. Render it once, always.",
  },
  dragging: {
    type: "{ item: string; over: { group: string; index: number } } | null",
    description: "What is being dragged, and where it would land now.",
  },
};

export default {
  kind: "hook",
  id: "use-drag-order",
  title: "useDragOrder",
  description:
    "Lets people put things in another order by pointer, by touch and from the keyboard.",
  category: "hooks",
  keywords: [
    "drag and drop",
    "sortable",
    "reorder",
    "kanban",
    "move between lists",
    "dnd",
    "drag handle",
  ],
  imports: ["useDragOrder", "moveItem"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Tasks() {
  const [tasks, setTasks] = useState(["Sand the hull", "Paint it", "Let it dry"]);
  const { groupProps, itemProps, handleProps, region } = useDragOrder({
    groups: [{ id: "tasks", items: tasks }],
    itemLabel: (task) => task,
    onMove: ({ from, to }) => setTasks(moveItem(tasks, from.index, to.index)),
  });

  return (
    <>
      <ul {...groupProps("tasks")}>
        {tasks.map((task) => (
          <li key={task} {...itemProps(task)}>
            <button type="button" {...handleProps(task)}>⠿</button>
            {task}
          </li>
        ))}
      </ul>
      {region}
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-drag-order-list", "use-drag-order-two-groups", "use-drag-order-grid"],
  exampleTitles: {
    "use-drag-order-list": "A list",
    "use-drag-order-two-groups": "Between two lists",
    "use-drag-order-grid": "Tiles that wrap",
  },
  notes: [
    {
      id: "menu",
      title: "Give the handle a menu",
      text: "Not everybody can drag. Make the handle a menu's trigger and draw an entry for each of `moves(id)`, as the examples do: a press opens it, a drag doesn't. Without a menu, a single tap does nothing, and people with only a pointer they can't hold down have no way to move an item.",
    },
    {
      id: "index",
      title: "What to do with a move",
      text: "Take the item out where it was and put it in at `to.index`: that index already counts without it. `moveItem(items, from, to)` does it within one array. Between two lists, filter the item out of all of them, then `splice` it into the one called `to.group`.",
    },
    {
      id: "server",
      title: "When a server decides",
      text: "Change your data in `onMove` at once and put it back if the server says no. If the data only changes later, the item glides back first and jumps when the answer comes. The announcement waits until the data has the move, so a refused one is never announced.",
    },
    {
      id: "style",
      title: "Styles",
      text: "The item itself moves, nothing is copied: what is typed or played in it goes on. During a drag the hook sets `transform` and `transition` on all items and puts back what was there. For a tilt or a scale, style an element inside the item. Use `data-dragging:` for a shadow and `data-over:` for the list that would take it. Put space between items with `gap` or margins, as you like.",
    },
    {
      id: "scroll",
      title: "Lists that scroll",
      text: "Near an edge the list scrolls, and once it can't go further, the page. An item that leaves a column which would cut it off is drawn above everything while it is dragged. That isn't possible for tiles and table rows, so let columns with those not scroll by themselves.",
    },
    {
      id: "changes",
      title: "When the list changes meanwhile",
      text: "If items come, go or change places during a drag, or the list is unmounted, the drag is broken off and `onMove` isn't called.",
    },
  ],
  signature: "useDragOrder(options: DragOrderOptions): UseDragOrderReturn",
  parameters: {
    "options.groups": options.groups,
    "options.groups[].id": group.id,
    "options.groups[].items": group.items,
    "options.groups[].label": group.label,
    "options.groups[].accepts": group.accepts,
    "options.itemLabel": options.itemLabel,
    "options.onMove": options.onMove,
    "move.item": move.item,
    "move.from": move.from,
    "move.to": move.to,
    "options.orientation": options.orientation,
    "options.grab": options.grab,
    "options.disabled": options.disabled,
    "options.labels": options.labels,
    "labels.handle": labels.handle,
    "labels.up": labels.up,
    "labels.down": labels.down,
    "labels.earlier": labels.earlier,
    "labels.later": labels.later,
    "labels.toStart": labels.toStart,
    "labels.toEnd": labels.toEnd,
    "labels.toGroup": labels.toGroup,
    "labels.moved": labels.moved,
  },
  returns: {
    type: "UseDragOrderReturn",
    description: "Props for your own elements, the moves for a menu, and what is being dragged.",
    rows: returned,
  },
  accessibility:
    "There are three ways to the same move: dragging, a menu with the moves that are possible, and Alt with an arrow key on the handle. In a vertical list Alt with Up and Down moves the item one place, and Alt with Left and Right moves it to the list beside it; in a row it is the other way round, and in a grid all four go to the tile next to it. Left and Right are mirrored from right to left. On a handle these keys never go back in the browser's history. There is no lifted mode in which other keys stop working. The focus stays on the handle, also when the item goes to another list, and `region` says where the item is now. Escape breaks a drag off, and doesn't close the dialog around it. Keep the handle at least 24 px wide and high.",
  motion:
    "Items slide aside and glide to their place in 200 ms. With reduced motion they are there at once; the item under the pointer still follows it.",
  size: {
    limit: 6500,
    why: "Dragging with every kind of pointer, keys, a menu, lists that scroll or cut off, tiles that wrap and right-to-left share the places that were measured.",
  },
} as const satisfies Item;
