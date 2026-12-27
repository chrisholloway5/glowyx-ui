import type { SortableTreeLabels, SortableTreeOwnProps, SortableTreeState } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const tree: PropDocs<SortableTreeOwnProps> = {
  value: {
    type: "readonly Node[]",
    description: "The nodes at the top, each with its children. Use it with onValueChange.",
  },
  defaultValue: {
    type: "readonly Node[]",
    description: "The tree at the start, when it keeps it itself.",
  },
  onValueChange: {
    type: "(value: Node[]) => void",
    description:
      "Called once for each move with the new tree. Yours is left alone, and what didn't change in the new one is the same object.",
  },
  onMove: {
    type: "(move: { id, parent, index, from }) => void",
    description:
      "Called after onValueChange with what moved. parent is an id, or null at the top, and index counts from 0. from is { parent, index }.",
  },
  label: { type: "string", description: "What the tree holds, for screen readers. Required." },
  getItemLabel: {
    type: "(node: Node) => string",
    description:
      "What people call a node. It names the handle, Move Team, and is said after a move. Default: its label, else its id.",
  },
  children: {
    type: "(node: Node, state: SortableTreeState) => ReactNode",
    description: "Draws what is in a row. Default: the node's name.",
  },
  maxDepth: {
    type: "number",
    description:
      "The most levels. A branch only goes where all of it fits, so one with children counts as two. Default: no limit.",
  },
  canMove: {
    type: "(node: Node, parent: Node | null, index: number) => boolean",
    description:
      "Whether a node may stand in parent, null at the top, at index. Asked before a place is offered. Default: everywhere.",
  },
  collapsible: {
    type: "boolean",
    default: "false",
    description: "Shows an arrow that folds the children of a node away.",
  },
  expanded: {
    type: "readonly string[]",
    description: "The ids of the nodes whose children show. Use it with onExpandedChange.",
  },
  defaultExpanded: {
    type: "readonly string[]",
    description: "Those whose children show at the start. Default: all.",
  },
  onExpandedChange: {
    type: "(expanded: string[]) => void",
    description:
      "Called when a node is opened or closed: by its arrow, by a pointer that rests on it during a drag, or because something went into it.",
  },
  handle: {
    type: '"handle" | "item"',
    default: '"handle"',
    description:
      "What a pointer takes hold of. With item it is the whole row, but for its fields: a finger rests on it for a moment first, so that it can still scroll. The handle stays for the menu and the keyboard, and shows under the pointer and with the focus.",
  },
  variant: {
    type: '"lines" | "separated"',
    default: '"lines"',
    description: "Joined rows in one box, or a card for each with lines that show what is in what.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The room in a row, and its handle: 24, 32 or 36px.",
  },
  indent: {
    type: "number",
    default: "24",
    description: "How far each level stands in, in px. A pointer goes as far for a level.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing can be moved. Fields in the rows and the arrows stay in use.",
  },
  empty: {
    type: "ReactNode",
    description: "Shown while there is nothing in the tree, such as No pages yet.",
  },
  labels: {
    type: "Partial<SortableTreeLabels>",
    description: "The words, for another language.",
  },
};

const state: PropDocs<SortableTreeState> = {
  level: { type: "number", description: "1 at the top." },
  position: { type: "number", description: "Its place among its siblings, from 1." },
  parent: { type: "string | null", description: "The id of its parent, null at the top." },
  hasChildren: { type: "boolean", description: "Whether anything is in it." },
  open: { type: "boolean", description: "Whether its children show." },
  dragging: { type: "boolean", description: "Whether a pointer has hold of it." },
};

const labels: PropDocs<SortableTreeLabels> = {
  handle: {
    type: "(item: string) => string",
    default: '"Move Team"',
    description: "Names a handle.",
  },
  children: {
    type: "(item: string) => string",
    default: '"Inside About us"',
    description: "Names the list of what is in a node, and the arrow that shows it.",
  },
  up: { type: "string", default: '"Move up"', description: "In the menu." },
  down: { type: "string", default: '"Move down"', description: "In the menu." },
  first: { type: "string", default: '"Move to the start"', description: "In the menu." },
  last: { type: "string", default: '"Move to the end"', description: "In the menu." },
  into: {
    type: "(item: string) => string",
    default: '"Move inside About us"',
    description: "In the menu, for the node above it on the same level.",
  },
  toTop: {
    type: "string",
    default: '"Move to the top level"',
    description: "In the menu of a node whose next steps the rules refuse.",
  },
  outOf: {
    type: "(item: string) => string",
    default: '"Move out of About us"',
    description: "In the menu, for its parent.",
  },
  moved: {
    type: "(move: { item; parent; position; count }) => string",
    default: '"Team, now inside About us, 2 of 3"',
    description: "What screen readers say after a move. parent is undefined at the top.",
  },
};

export default {
  kind: "component",
  id: "sortable-tree",
  title: "Sortable Tree",
  description: "A nested list people arrange by dragging, from a menu or with the keyboard.",
  category: "data-display",
  keywords: [
    "drag and drop",
    "nested list",
    "menu editor",
    "reorder tree",
    "page tree",
    "outline",
    "hierarchy",
  ],
  imports: ["SortableTree"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Pages() {
  const [pages, setPages] = useState([
    { id: "about", label: "About us", children: [{ id: "team", label: "Team" }] },
    { id: "contact", label: "Contact" },
  ]);

  return <SortableTree label="Pages" value={pages} onValueChange={setPages} />;
}`,
  clientUsage: true,
  size: {
    limit: 5900,
    why: "Dragging in two directions, the rules for a place, the menu, the keys and the folding of branches are all in the one component.",
  },
  examples: ["sortable-tree-menu", "sortable-tree-with-fields", "sortable-tree-rules"],
  exampleTitles: {
    "sortable-tree-menu": "The menu of a website, two levels deep",
    "sortable-tree-with-fields": "With names to edit, and branches to fold away",
    "sortable-tree-rules": "Files only in folders, dragged by the whole row",
  },
  notes: [
    {
      id: "nodes",
      title: "Your own nodes",
      text: "A node needs an `id` that no other has, and `children` if anything is in it. All else in it is yours, and comes back in `onValueChange` with the types you gave it. A node whose last child goes keeps an empty list.",
    },
    {
      id: "level",
      title: "Up and down for the place, sideways for the level",
      text: "A line shows where the row will land, and starts at its level. Between two rows several levels may be possible: go sideways to choose, a level for each `indent`. A branch goes as one, with the number of rows that are in it. Resting on a closed branch opens it.",
    },
    {
      id: "rules",
      title: "Where a node may go",
      text: "`maxDepth` and `canMove` are asked while a row is dragged, so a place that isn't allowed is never shown, and never in a menu. Check a move on your server all the same.",
    },
    {
      id: "server",
      title: "Saving a move",
      text: "`onMove` says what moved, once for each move: send that, or the whole `value`. If saving fails, set the old value again. For an undo, give the node, `from.parent` and `from.index` to `moveNode`.",
      code: "setPages((pages) => moveNode(pages, move.id, move.from.parent, move.from.index));",
    },
    {
      id: "fields",
      title: "What is typed in a row",
      text: "Among its siblings a row keeps its element, and all that is typed or played in it. In another branch it is a new element: keep what it holds in your own state.",
    },
    {
      id: "many",
      title: "Many rows",
      text: "Only the rows in which something changes are drawn again, so a drag stays quick with 1,000 of them. When your own component is drawn, all are, unless `children` is the same function as before: keep it outside of your component, or in `useCallback`.",
    },
    {
      id: "arrange",
      title: "To arrange, not to choose",
      text: "It is a list with buttons and not the `tree` of a file manager, in which the arrow keys walk and one node is chosen. So a row may hold fields, links and buttons, and Tab goes to each.",
    },
  ],
  props: [
    {
      component: "SortableTree",
      rows: tree,
      inherits: {
        text: "className, ref and any other attribute of a div go to the element around the tree. For items on one level, see",
        label: "Sortable List",
        href: "/docs/components/sortable-list/",
      },
    },
    { component: "SortableTreeState", rows: state },
    { component: "SortableTreeLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["lines", "separated"],
      handle: ["handle", "item"],
      size: ["sm", "md", "lg"],
      state: ["default", "disabled"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "To the handle of each row, its arrow and what is in it." },
    { keys: "Enter, Space", action: "On a handle: opens the menu with the places it can go to." },
    {
      keys: "Alt + Arrow up, Alt + Arrow down",
      action: "On a handle: moves the node among its siblings.",
    },
    {
      keys: "Alt + Arrow right",
      action: "On a handle: moves the node into the one above it on the same level.",
    },
    {
      keys: "Alt + Arrow left",
      action:
        "On a handle: moves the node out, to the place after its parent. Where people write from right to left, the two are the other way round.",
    },
    { keys: "Escape", action: "During a drag: puts the row back." },
  ],
  accessibility:
    "Nested lists with buttons, so a screen reader says how many are in each, and each is named after its node. Every handle opens a menu with the places the node can go to: nobody has to drag. After a move the place is said, now inside About us, 2 of 3, and the handle keeps the focus. The arrow of a branch says whether it is open. Handles and arrows are at least 24px.",
  motion: "Rows glide to their new places over 200 ms. With reduced motion they are there at once.",
  variables: [
    {
      name: "--glowyx-sortable-tree-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a row that has a frame.",
      part: "sortable-tree-row",
    },
  ],
} as const satisfies Item;
