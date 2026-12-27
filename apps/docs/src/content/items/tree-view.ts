import type { TreeViewActions, TreeViewLabels, TreeViewOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const tree: PropDocs<TreeViewOwnProps> = {
  label: { type: "string", description: "What the tree holds, for screen readers. Required." },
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
    description: "The nodes in one.",
  },
  hasChildren: {
    type: "(node: Node) => boolean | undefined",
    default: "node.hasChildren",
    description: "Says that there are children although none are here yet.",
  },
  getLabel: {
    type: "(node: Node) => string",
    default: "node.label",
    description:
      "The name of a node, which its row shows, and which typed letters and the search look for.",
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
    description: "Called when a node opens or closes. Not for what a search opens.",
  },
  selected: {
    type: "readonly string[]",
    description:
      "The ids of the chosen nodes, when you hold them, also for a single one. With checkboxes, of the ticked ones that have no children.",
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
      "single and multiple choose rows, each on its own. checkbox shows boxes, and a tick on a parent ticks what is in it.",
  },
  isDisabled: {
    type: "(node: Node) => boolean | undefined",
    default: "node.disabled",
    description:
      "Whether a node can't be chosen, ticked or acted on, and has no menu. It can still be opened.",
  },
  loadChildren: {
    type: "(node: Node) => Promise<unknown>",
    description:
      "Fetches the children of a node that has none here yet, when it is first open. Put them into nodes, then resolve. When it rejects, the row says so and offers to try again.",
  },
  onAction: {
    type: "(node: Node) => void",
    description:
      "What Enter does, and a press, or a double press where one press chooses. Without it, Enter does what a press does.",
  },
  icon: {
    type: "(node: Node, state: { isOpen: boolean }) => ReactNode",
    description: "A picture before each name, such as an open or a closed folder.",
  },
  guides: {
    type: "boolean",
    default: "false",
    description: "Shows a line for each level. Those of the branch that has the focus light up.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "How high a row is: 28, 32 or 40 px. A long name makes it higher.",
  },
  search: {
    type: "string",
    default: '""',
    description:
      "Leaves only the names in which this stands, with what they are in and what is in them. What was open before comes back when it is empty again.",
  },
  itemMenu: {
    type: "(node: Node) => ReactNode",
    description:
      "The items of a menu for a node, as MenuItems. Return nothing for a node without a menu.",
  },
  openOn: {
    type: '"arrow" | "row"',
    default: '"arrow"',
    description:
      "What opens a node: the arrow alone, or a press anywhere on the row, for a tree in which people only find their way. With checkboxes it is always the arrow.",
  },
  virtual: {
    type: '"auto" | boolean',
    default: '"auto"',
    description:
      "Draws only the rows near the view. auto does so from 200 open rows. Give the tree a height, or it scrolls with the page.",
  },
  renderItem: {
    type: "(row: UseTreeRow<Node>) => ReactNode",
    description: "Draws a row your own way. It has to return a TreeItem.",
  },
  empty: {
    type: "ReactNode",
    description: "Shown while there are no nodes. Default: a line of text.",
  },
  actionsRef: {
    type: "Ref<TreeViewActions>",
    description: "Opens, closes and shows nodes from outside.",
  },
  labels: {
    type: "Partial<TreeViewLabels>",
    description: "The words, for another language.",
  },
};

const actions: PropDocs<TreeViewActions> = {
  toggle: { type: "(id: string) => void", description: "Opens a node, or closes it." },
  expandAll: {
    type: "() => void",
    description: "Opens all nodes that are here. Those that still have to load do so.",
  },
  collapseAll: { type: "() => void", description: "Closes all nodes." },
  reveal: {
    type: "(id: string, options?: { focus?: boolean }) => void",
    description:
      "Opens all that a node is in and scrolls to it. With focus it also puts the focus there.",
  },
};

const labels: PropDocs<TreeViewLabels> = {
  empty: { type: "string", default: '"Nothing here"', description: "In a tree without nodes." },
  noMatches: {
    type: "string",
    default: '"Nothing found"',
    description: "Where a search finds nothing.",
  },
  matches: {
    type: "(count: number) => string",
    default: '"3 found"',
    description: "What a screen reader says after a search.",
  },
  failed: {
    type: "string",
    default: '"Couldn\'t be loaded"',
    description: "In a row whose children didn't come.",
  },
  retry: { type: "string", default: '"Try again"', description: "Beside it." },
  holds: {
    type: "string",
    default: '"holds what is chosen"',
    description: "For screen readers, on a closed row with a chosen one in it.",
  },
};

export default {
  kind: "component",
  id: "tree-view",
  title: "Tree View",
  description: "Things inside things: folders, categories, places, with choosing and ticking.",
  category: "data-display",
  keywords: [
    "treeview",
    "file tree",
    "folders",
    "hierarchy",
    "nested list",
    "categories",
    "checkbox tree",
    "lazy loading",
  ],
  imports: ["TreeView"],
  usage: `const places = [
  { id: "no", label: "Norway", children: [{ id: "bergen", label: "Bergen" }] },
  { id: "pt", label: "Portugal", children: [{ id: "porto", label: "Porto" }] },
];

export function Places() {
  return <TreeView label="Places" nodes={places} selectionMode="single" />;
}`,
  examples: [
    "tree-view-basic",
    "tree-view-ticks",
    "tree-view-find",
    "tree-view-menu",
    "tree-view-loaded-later",
    "tree-view-own-rows",
  ],
  exampleTitles: {
    "tree-view-basic": "The categories of a shop",
    "tree-view-ticks": "Rights in groups",
    "tree-view-find": "Finding a name",
    "tree-view-menu": "A menu on every row",
    "tree-view-loaded-later": "Branches from a server",
    "tree-view-own-rows": "Links with a number",
  },
  notes: [
    {
      id: "presses",
      title: "What a press does",
      text: 'The arrow opens a node, and the rest of the row chooses it. In a tree without a choice the whole row opens it, or runs `onAction`. Where people only find their way, as in the menu of a site, `openOn="row"` does both at once. With `multiple` a press chooses this row alone, with Ctrl or Cmd one more, with Shift all up to it, and a finger adds one with each tap.',
    },
    {
      id: "buttons",
      title: "No buttons in a row",
      text: "A screen reader takes a row of a tree as one thing, and nobody who uses it can reach a button inside. So what can be done with a node belongs into `itemMenu`. The menu opens with the right button, a long press, the menu key or Shift+F10, and from three dots that a pointer finds. Rows that need fields and buttons are better off in a Sortable Tree or a table.",
    },
    {
      id: "search",
      title: "While somebody searches",
      text: "Put a Search Field above and pass its text as `search`. Accents and capitals don't matter. A branch that matches keeps all that is in it, and stays closed. The number of matches is announced, so the field needs no `resultText`. With checkboxes, a tick on a parent then ticks only what has been found in it. Children that haven't been loaded can't be found: ask your server, and pass what it finds as `nodes`.",
    },
    {
      id: "many",
      title: "Many nodes",
      text: "From 200 open rows on, only those near the view are in the page, so 10,000 nodes open at once. That works in a tree with a height, such as `h-96`, and in one that scrolls with the page. Keep `nodes` and the functions the same from one drawing to the next, outside of your component or in useMemo, or the whole tree is read again each time.",
    },
    {
      id: "own-rows",
      title: "Rows of your own",
      text: "`renderItem` returns a TreeItem with the parts that you want in it: TreeItemToggle, TreeItemCheck, TreeItemIcon, TreeItemLabel and TreeItemMenu. What else you put there is read as part of the row's name. For rows that lead somewhere, pass a link: `<TreeItem render={<a href={row.node.href} />} />`. Enter then follows it.",
    },
  ],
  props: [
    { component: "TreeView", rows: tree, inherits: renderNote("div") },
    { component: "TreeViewActions", rows: actions },
    { component: "TreeViewLabels", rows: labels },
  ],
  variables: [
    {
      name: "--glowyx-tree-view-step",
      default: "1.25rem",
      description: "How far each level stands in.",
      part: "tree-item",
    },
  ],
  variants: {
    axes: {
      selection: ["none", "single", "multiple", "checkbox"],
      size: ["sm", "md", "lg"],
      guides: ["off", "on"],
      icons: ["off", "on"],
      state: ["ready", "loading-branch", "failed-branch"],
    },
    except: [
      {
        when: { state: ["loading-branch", "failed-branch"], size: ["sm", "lg"] },
        why: "A branch that loads or failed looks the same in every size.",
      },
      {
        when: { state: ["loading-branch", "failed-branch"], guides: ["off"] },
        why: "It looks the same without the lines.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the tree, which is one stop, and on past it." },
    { keys: "Arrow up, Arrow down", action: "To the row above or below." },
    { keys: "Arrow right", action: "Opens the row, or goes to the first one in it." },
    {
      keys: "Arrow left",
      action:
        "Closes the row, or goes to the one that it is in. Where people write from right to left, the two are the other way round.",
    },
    { keys: "Home, End", action: "To the first and the last row." },
    { keys: "*", action: "Opens all rows beside this one." },
    { keys: "Letters", action: "To the next row whose name begins with them." },
    { keys: "Enter", action: "Runs onAction. Without it, does what a press does." },
    { keys: "Space", action: "Chooses or ticks the row." },
    {
      keys: "Shift + Arrow up, Shift + Arrow down",
      action: "With multiple: chooses the next row too.",
    },
    { keys: "Ctrl + A, Cmd + A", action: "With multiple and checkbox: chooses all." },
    { keys: "Shift + F10, Menu key", action: "Opens the menu of the row, where it has one." },
  ],
  accessibility:
    "A tree with one stop for Tab, in which each row says its level, its place and whether it is open, chosen or ticked. The arrow, the box and the dots are pictures for the eyes: the row itself does all of it by keys. A row whose children load is busy. When they don't come, its text says so and it is announced. Closing a row that has the chosen one in it leaves a dot on it, and the same in words. After a menu the focus is on the row again, or on the one that has taken its place.",
  motion: "The arrow of a row turns. With reduced motion it is simply turned.",
  size: {
    limit: 5200,
    why: "The rows with their arrow, box, name and dots, the search, the branches that load or fail and one menu for all rows go by one tree, and each part draws only its own.",
  },
} as const satisfies Item;
