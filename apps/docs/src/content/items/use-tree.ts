import type { UseTreeOptions, UseTreeReturn, UseTreeRow } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseTreeOptions> = {
  nodes: {
    type: "readonly Node[]",
    description:
      "The nodes at the top, each with its children. A TreeNode, which has id, label, children, hasChildren and disabled, needs none of the functions below.",
  },
  getId: {
    type: "(node: Node) => string",
    default: "node.id",
    description: "No two nodes may have the same id. Only the first of them is shown.",
  },
  getChildren: {
    type: "(node: Node) => readonly Node[] | undefined",
    default: "node.children",
    description: "The nodes below one. An empty list is a node without children.",
  },
  hasChildren: {
    type: "(node: Node) => boolean | undefined",
    default: "node.hasChildren",
    description: "Says that there are children although none are here yet.",
  },
  getLabel: {
    type: "(node: Node) => string",
    default: "node.label",
    description: "What people call a node. Typed letters look for it.",
  },
  expanded: {
    type: "readonly string[]",
    description: "The ids of the open nodes, when you hold them.",
  },
  defaultExpanded: {
    type: "readonly string[] | true",
    default: "[]",
    description: "The ids of those that are open at first, or true for all.",
  },
  onExpandedChange: {
    type: "(expanded: string[]) => void",
    description: "Called when a node opens or closes.",
  },
  selected: {
    type: "readonly string[]",
    description:
      "The ids of the chosen nodes, when you hold them, also for a single one. In checkbox mode, of the ticked leaves.",
  },
  defaultSelected: {
    type: "readonly string[]",
    default: "[]",
    description: "The ids of those that are chosen at first.",
  },
  onSelectedChange: {
    type: "(selected: string[]) => void",
    description: "Called when the choice changes.",
  },
  selectionMode: {
    type: '"none" | "single" | "multiple" | "checkbox"',
    default: '"none"',
    description:
      "single and multiple choose rows, each on its own. With checkbox a tick on a parent ticks what is below it.",
  },
  isDisabled: {
    type: "(node: Node) => boolean | undefined",
    default: "node.disabled",
    description:
      "Whether a node can't be chosen, ticked or acted on. It can still be opened, and says nothing about the nodes below it.",
  },
  loadChildren: {
    type: "(node: Node) => Promise<unknown>",
    description:
      "Fetches the children of a node that has none here yet, when it is first open. Put them into nodes, then resolve. When it rejects, the node closes, and opening it tries again.",
  },
  onAction: {
    type: "(node: Node) => void",
    description:
      "What Enter does, and a press, or a double press where one press chooses. In checkbox mode, Enter alone. Without it, Enter does what a press does.",
  },
};

const row: PropDocs<UseTreeRow> = {
  id: { type: "string", description: "The node's id. It makes a good key." },
  node: { type: "Node", description: "Your node." },
  label: { type: "string", description: "What getLabel gave for it." },
  level: { type: "number", description: "How deep it is, 1 at the top. Indent the row by it." },
  position: { type: "number", description: "Its place among its siblings, from 1." },
  setSize: { type: "number", description: "How many siblings there are, with itself." },
  parent: { type: "string | null", description: "The id of its parent, null at the top." },
  hasChildren: { type: "boolean", description: "Whether it can be opened." },
  isOpen: { type: "boolean", description: "Whether it is open." },
  checked: {
    type: 'boolean | "mixed"',
    description:
      'Whether it is chosen or ticked. "mixed" is a parent with only some ticked below it.',
  },
  isDisabled: { type: "boolean", description: "What isDisabled gave for it." },
  isLoading: { type: "boolean", description: "Whether its children are on their way." },
  error: {
    type: "unknown",
    description: "What loadChildren threw the last time, until it is tried again.",
  },
  isTabStop: {
    type: "boolean",
    description:
      "Whether Tab stops here: at one row of the tree. A virtual list has to keep it in the page.",
  },
};

const returned: PropDocs<UseTreeReturn> = {
  rows: {
    type: "UseTreeRow[]",
    description: "What is open, top to bottom. Draw one element for each, side by side.",
  },
  treeProps: {
    type: "{ ref, role, onKeyDown, … }",
    description: "For the element around the rows. Give it a name too, with aria-label.",
  },
  rowProps: {
    type: "(row: UseTreeRow) => { role, tabIndex, aria-level, onClick, … }",
    description:
      "For the element of a row. It has data-open, data-selected, data-checked, data-indeterminate and data-disabled for your styles.",
  },
  toggleProps: {
    type: "(row: UseTreeRow) => { aria-hidden, onClick, … }",
    description:
      "For the arrow in a row: a press on it opens and closes, and doesn't choose the row. In a row without children it does nothing.",
  },
  toggle: { type: "(id: string) => void", description: "Opens a node, or closes it." },
  expandAll: {
    type: "() => void",
    description: "Opens all nodes that are here. Those that still have to load do so.",
  },
  collapseAll: { type: "() => void", description: "Closes all nodes." },
  reveal: {
    type: "(id: string, options?: { focus?: boolean }) => void",
    description:
      "Opens all that is above a node and scrolls to it. With focus it also puts the focus there.",
  },
};

export default {
  kind: "hook",
  id: "use-tree",
  title: "useTree",
  description: "The state and the keys of a tree: what is open, chosen, ticked and in focus.",
  category: "hooks",
  keywords: [
    "tree view",
    "treeview",
    "file tree",
    "folders",
    "nested list",
    "hierarchy",
    "checkbox tree",
    "lazy loading",
  ],
  imports: ["useTree"],
  usage: `export function Places() {
  const { rows, treeProps, rowProps } = useTree({
    nodes: [
      { id: "no", label: "Norway", children: [{ id: "bergen", label: "Bergen" }] },
      { id: "pt", label: "Portugal", children: [{ id: "porto", label: "Porto" }] },
    ],
    selectionMode: "single",
  });

  return (
    <ul {...treeProps} aria-label="Places">
      {rows.map((row) => (
        <li key={row.id} {...rowProps(row)} style={{ paddingInlineStart: row.level * 16 }}>
          {row.hasChildren && (row.isOpen ? "▾ " : "▸ ")}
          {row.label}
        </li>
      ))}
    </ul>
  );
}`,
  clientUsage: true,
  examples: ["use-tree-basic", "use-tree-ticks", "use-tree-lazy", "use-tree-long"],
  exampleTitles: {
    "use-tree-ticks": "With ticks",
    "use-tree-lazy": "Children fetched on opening",
    "use-tree-long": "A very long tree",
  },
  notes: [
    {
      id: "flat",
      title: "A flat list of rows",
      text: "`rows` has only what is open, one after the other, and `level` says how deep each is. So draw them side by side, not one inside the other, and indent them yourself. What a nested list would tell a screen reader is in the attributes of `rowProps`.",
    },
    {
      id: "presses",
      title: "What a press does",
      text: "Without a choice a press opens and closes, or runs `onAction`. In `single` and `checkbox` it chooses or ticks. In `multiple` it chooses this row alone, with Ctrl or Cmd one more, with Shift all up to it, and a finger adds one with each tap. Give the arrow `toggleProps`, so that people can open a row without choosing it. A press on a button or a link in a row is left to that.",
    },
    {
      id: "ticks",
      title: "Ticks",
      text: "In checkbox mode `selected` holds the ticked leaves and never their parents, whose tick follows from what is below. Two cases differ: a ticked parent whose children aren't here yet stands under its own id until they come, and `onSelectedChange` then gives you its leaves instead. A leaf that is disabled keeps the state it has when its parent is ticked. Draw the tick as a picture, with `aria-hidden`: the row itself is the checkbox.",
    },
    {
      id: "buttons",
      title: "Buttons in a row",
      text: "Give a button in a row `tabIndex={row.isTabStop ? 0 : -1}`. Tab then goes from the row to its own buttons, and not through those of all the others.",
    },
    {
      id: "long",
      title: "Very long trees",
      text: "Pass the rows through `useVirtualRows`, with the index of the row that `isTabStop` in its `keep`. Its `measure` is the row's ref, since `rowProps` has none. Call `reveal` with `focus: true` there: without the focus, a row that isn't drawn yet can't be scrolled to.",
    },
  ],
  signature: "useTree<Node>(options: UseTreeOptions<Node>): UseTreeReturn<Node>",
  parameters: {
    "options.nodes": options.nodes,
    "options.selectionMode": options.selectionMode,
    "options.expanded": options.expanded,
    "options.defaultExpanded": options.defaultExpanded,
    "options.onExpandedChange": options.onExpandedChange,
    "options.selected": options.selected,
    "options.defaultSelected": options.defaultSelected,
    "options.onSelectedChange": options.onSelectedChange,
    "options.onAction": options.onAction,
    "options.loadChildren": options.loadChildren,
    "options.isDisabled": options.isDisabled,
    "options.getId": options.getId,
    "options.getChildren": options.getChildren,
    "options.hasChildren": options.hasChildren,
    "options.getLabel": options.getLabel,
  },
  returns: {
    type: "UseTreeReturn<Node>",
    description: "The rows to draw, props for your own elements, and ways to open and to go.",
    rows: {
      rows: returned.rows,
      "rows[].id": row.id,
      "rows[].node": row.node,
      "rows[].label": row.label,
      "rows[].level": row.level,
      "rows[].position": row.position,
      "rows[].setSize": row.setSize,
      "rows[].parent": row.parent,
      "rows[].hasChildren": row.hasChildren,
      "rows[].isOpen": row.isOpen,
      "rows[].checked": row.checked,
      "rows[].isDisabled": row.isDisabled,
      "rows[].isLoading": row.isLoading,
      "rows[].error": row.error,
      "rows[].isTabStop": row.isTabStop,
      treeProps: returned.treeProps,
      rowProps: returned.rowProps,
      toggleProps: returned.toggleProps,
      toggle: returned.toggle,
      expandAll: returned.expandAll,
      collapseAll: returned.collapseAll,
      reveal: returned.reveal,
    },
  },
  accessibility:
    "The tree pattern of WAI-ARIA, with one stop for Tab: the chosen row, the first of several, or the closed row that holds it, else the first row. Up, Down, Home and End move. Right opens a row, then goes into it. Left closes it, then goes out to its parent; both are mirrored from right to left. Letters go to the next row that begins with them, and * opens all rows beside the current one. Space chooses or ticks, and Enter runs onAction. In multiple, Shift with Up, Down, Home, End or Space extends the choice, and Ctrl or Cmd with A chooses all. When the row that has the focus is closed away or deleted, the focus goes to its next sibling, else to the one before it, else to its parent. Chosen rows are said by aria-selected, ticked ones by aria-checked, and a tree without a choice has neither. Name the tree with aria-label or aria-labelledby. The hook doesn't say when children couldn't be loaded: show it in the row, and say it with useAnnounce, as the example does.",
  size: {
    limit: 3900,
    why: "Opening, four ways to choose, ticks with their parents, all keys of a tree, children that load, and a focus that is never lost share the same list of rows.",
  },
} as const satisfies Item;
