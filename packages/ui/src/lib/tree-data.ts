/** A node of a tree: a folder, a page, a person with a team. */
export interface TreeNode<Data = unknown> {
  /** No other node of the tree has it. */
  id: string;
  label: string;
  /** An empty list is a folder with nothing in it. */
  children?: readonly TreeNode<Data>[] | undefined;
  /** Says that there are children although none are here yet, for those that load on opening. */
  hasChildren?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Whatever else belongs to it. */
  data?: Data | undefined;
}

/** A node made from a row, which is always in `data`. */
export interface TreeNodeOfRow<Row> extends TreeNode<Row> {
  data: Row;
  children?: readonly TreeNodeOfRow<Row>[] | undefined;
}

/** A node in the flat list of what is open, with what `aria-level` and its neighbours need. */
export interface TreeRow<Node = TreeNode> {
  id: string;
  node: Node;
  /** 1 at the top. */
  level: number;
  /** Its place among its siblings, from 1. */
  position: number;
  /** How many siblings there are, with itself. */
  setSize: number;
  /** The id of its parent, `null` at the top. */
  parent: string | null;
  /** Whether it can be opened. */
  hasChildren: boolean;
  /** Whether it is open. Always false without children. */
  isOpen: boolean;
}

/** What a node needs to have for these functions to find their way. */
interface Branch {
  id: string;
  children?: readonly Branch[] | undefined;
  hasChildren?: boolean | undefined;
}

export interface FlattenTreeOptions<Node> {
  /** The ids of the open nodes, or `true` for all. */
  expanded: readonly string[] | ReadonlySet<string> | true;
  /** Default: `node.id`. */
  getId?: ((node: Node) => string) | undefined;
  /** Default: `node.children`. */
  getChildren?: ((node: Node) => readonly Node[] | undefined) | undefined;
  /** For children that aren't here yet. Default: `node.hasChildren`. */
  hasChildren?: ((node: Node) => boolean | undefined) | undefined;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** What was said already: a tree is flattened in every render. */
const said = new Set<string>();

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (said.has(message)) return;
  said.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

// Nothing here calls itself: a chain of some thousand levels would overflow the stack.

/**
 * The open part of a tree as a flat list, top to bottom, for a list with levels, a table or a virtual
 * list. Of two nodes with one id, as also in a tree that holds itself, only the first is in it.
 */
export function flattenTree<Node extends Branch>(
  nodes: readonly Node[],
  options: FlattenTreeOptions<Node>,
): TreeRow<Node>[];
export function flattenTree<Node>(
  nodes: readonly Node[],
  options: FlattenTreeOptions<Node> &
    Required<Pick<FlattenTreeOptions<Node>, "getId" | "getChildren">>,
): TreeRow<Node>[];
export function flattenTree<Node>(
  nodes: readonly Node[],
  {
    expanded,
    getId = (node) => (node as Branch).id,
    getChildren = (node) => (node as Branch).children as readonly Node[] | undefined,
    hasChildren = (node) => (node as Branch).hasChildren,
  }: FlattenTreeOptions<Node>,
): TreeRow<Node>[] {
  const open = expanded === true ? null : new Set(expanded);
  const rows = new Map<string, TreeRow<Node>>();
  let skipped = false;
  let list = { nodes, next: 0, parent: null as string | null };
  // The lists that are waiting for the one below them to end.
  const waiting: (typeof list)[] = [];
  for (;;) {
    if (list.next >= list.nodes.length) {
      const above = waiting.pop();
      if (!above) break;
      list = above;
      continue;
    }
    const node = list.nodes[list.next] as Node;
    list.next += 1;
    const id = getId(node);
    if (rows.has(id)) {
      warn(`two nodes of a tree have the id "${id}", or it holds itself. Only the first is shown.`);
      skipped = true;
      continue;
    }
    const children = getChildren(node) ?? [];
    const openable = children.length > 0 || hasChildren(node) === true;
    const isOpen = openable && (!open || open.has(id));
    rows.set(id, {
      id,
      node,
      level: waiting.length + 1,
      position: list.next,
      setSize: list.nodes.length,
      parent: list.parent,
      hasChildren: openable,
      isOpen,
    });
    if (isOpen) {
      waiting.push(list);
      list = { nodes: children, next: 0, parent: id };
    }
  }
  const flat = [...rows.values()];
  if (skipped) countSiblings(flat);
  return flat;
}

/** Counts anew who stands beside whom, once some have been left out. */
function countSiblings(rows: readonly TreeRow<unknown>[]): void {
  const sizes = new Map<string | null, number>();
  for (const row of rows) {
    row.position = (sizes.get(row.parent) ?? 0) + 1;
    sizes.set(row.parent, row.position);
  }
  for (const row of rows) row.setSize = sizes.get(row.parent) as number;
}

/**
 * Nests rows that name their parent, as a database gives them, and keeps their order. A row whose
 * parent isn't among them stands at the top. Rows that are each other's parents are cut apart at the
 * first of them. Each node has its row in `data`, and an id made into text.
 */
export function treeFromParents<Row>(
  rows: readonly Row[],
  getId: (row: Row) => string | number,
  getParentId: (row: Row) => string | number | null | undefined,
  /** Default: the id. */
  getLabel: (row: Row) => string = (row) => String(getId(row)),
): TreeNodeOfRow<Row>[] {
  interface Entry {
    node: TreeNodeOfRow<Row>;
    children: TreeNodeOfRow<Row>[];
    order: number;
    above: Entry | undefined;
    /** The walk that has come by. */
    walk: number;
  }
  const entries = new Map<string, Entry>();
  for (const row of rows) {
    const id = String(getId(row));
    if (entries.has(id)) {
      warn(`two rows of a tree have the id "${id}". Only the first is kept.`);
      continue;
    }
    const node = { id, label: getLabel(row), data: row };
    entries.set(id, { node, children: [], order: entries.size, above: undefined, walk: -1 });
  }
  for (const entry of entries.values()) {
    const parent = getParentId(entry.node.data);
    if (parent != null) entry.above = entries.get(String(parent));
  }
  // Up from each row, until the top or a row that a walk has seen. Seen on this very walk: a loop.
  for (const start of entries.values()) {
    let at: Entry | undefined = start;
    while (at && at.walk < 0) {
      at.walk = start.order;
      at = at.above;
    }
    if (at?.walk !== start.order) continue;
    let first = at;
    for (let next = at.above; next && next !== at; next = next.above) {
      if (next.order < first.order) first = next;
    }
    first.above = undefined;
    warn(`the row "${first.node.id}" of a tree is below itself. It stands at the top now.`);
  }
  const top: TreeNodeOfRow<Row>[] = [];
  for (const { node, above } of entries.values()) {
    if (!above) {
      top.push(node);
      continue;
    }
    above.children.push(node);
    above.node.children = above.children;
  }
  return top;
}

/**
 * Builds folders from paths such as "src/lib/date.ts", in the order they are met. A node's id is its
 * path, its label the last part of it. A folder has `children`, a file has none; a path that ends in
 * the separator is a folder with nothing in it. With a slash, both kinds of slash part a path.
 */
export function treeFromPaths(paths: readonly string[], separator = "/"): TreeNode<never>[] {
  interface Folder extends TreeNode<never> {
    children?: Folder[] | undefined;
  }
  const slashes = separator === "/" || separator === "\\";
  const top: Folder[] = [];
  const known = new Map<string, Folder>();
  for (const path of paths) {
    const parts = path.split(slashes ? /[\\/]/ : separator);
    const isFolder = parts.at(-1) === "";
    const names = parts.filter((part) => part !== "" && !(slashes && part === "."));
    let siblings = top;
    let id = "";
    names.forEach((label, at) => {
      id = at === 0 ? label : id + separator + label;
      let node = known.get(id);
      if (!node) {
        node = { id, label };
        known.set(id, node);
        siblings.push(node);
      }
      if (at < names.length - 1 || isFolder) {
        node.children ??= [];
        siblings = node.children;
      }
    });
  }
  return top;
}

/** The nodes from the top down to the one with this id, itself last. `null` when it isn't there. */
function pathTo<Node extends Branch>(nodes: readonly Node[], id: string): Node[] | null {
  // Also what keeps a tree that holds itself from going on for ever.
  const parents = new Map<Node, Node | null>();
  const waiting: { node: Node; parent: Node | null }[] = [];
  const add = (children: readonly Node[], parent: Node | null) => {
    // The last one is taken first, so that the first in the page is met first.
    for (let at = children.length - 1; at >= 0; at -= 1) {
      waiting.push({ node: children[at] as Node, parent });
    }
  };
  add(nodes, null);
  for (let next = waiting.pop(); next; next = waiting.pop()) {
    const { node, parent } = next;
    if (parents.has(node)) continue;
    parents.set(node, parent);
    if (node.id === id) {
      const path: Node[] = [];
      for (let at: Node | null = node; at; at = parents.get(at) ?? null) path.push(at);
      return path.reverse();
    }
    add(childrenOf(node), node);
  }
  return null;
}

const childrenOf = <Node extends Branch>(node: Node) => (node.children ?? []) as readonly Node[];

/** The tree with other children in the last node of `path`, or at the top when `path` is empty. */
function withChildren<Node extends Branch>(
  nodes: readonly Node[],
  path: readonly Node[],
  children: readonly Node[],
): readonly Node[] {
  let changed = children;
  for (let at = path.length - 1; at >= 0; at -= 1) {
    const old = path[at] as Node;
    const siblings = at > 0 ? childrenOf(path[at - 1] as Node) : nodes;
    // `with` and `toSpliced` would be shorter, but are missing in browsers that Tailwind 4 supports.
    changed = siblings.map((node) => (node === old ? { ...old, children: changed } : node));
  }
  return changed;
}

/**
 * A new tree in which one node, with all below it, stands in `parent` (`null` for the top) at `index`.
 * The index counts without the node itself: 1 is after the first of the others. Beyond the end is the
 * end. The tree comes back as it was, the same object, when nothing moves: into the node itself or
 * below it, to where it is already, or with an id that isn't there.
 */
export function moveNode<Node extends Branch>(
  nodes: readonly Node[],
  id: string,
  parent: string | null,
  index: number,
): Node[] {
  const same = nodes as Node[];
  const path = pathTo(nodes, id);
  const target = parent === null ? [] : pathTo(nodes, parent);
  const node = path?.at(-1);
  if (!path || !node || !target || target.includes(node)) return same;

  const from = path.slice(0, -1);
  const siblings = from.length > 0 ? childrenOf(from.at(-1) as Node) : nodes;
  const place = siblings.indexOf(node);
  const stays = from.at(-1) === target.at(-1);
  const count = target.length > 0 ? childrenOf(target.at(-1) as Node).length : nodes.length;
  const last = stays ? count - 1 : count;
  const at = Math.min(Math.max(Math.trunc(index) || 0, 0), last);
  if (stays && at === place) return same;

  const without = withChildren(
    nodes,
    from,
    siblings.filter((other) => other !== node),
  );
  // Looked up anew: the way to it may have changed with the node's going.
  const way = parent === null ? [] : (pathTo(without, parent) as Node[]);
  const others = way.length > 0 ? childrenOf(way.at(-1) as Node) : without;
  return withChildren(without, way, [...others.slice(0, at), node, ...others.slice(at)]) as Node[];
}

/** Whether the node `id` is somewhere below the node `of`. A node isn't below itself. */
export function isDescendant<Node extends Branch>(
  nodes: readonly Node[],
  id: string,
  of: string,
): boolean {
  return id !== of && (pathTo(nodes, id)?.some((node) => node.id === of) ?? false);
}
