import { type FindTextOptions, findText } from "./find-text.js";
import { type FlattenTreeOptions, flattenTree, type TreeNode, type TreeRow } from "./tree-data.js";

export interface TreeViewSearchOptions<Node>
  extends Omit<FlattenTreeOptions<Node>, "expanded">,
    Pick<FindTextOptions, "locale"> {
  /** What is searched in. Default: `node.label`. */
  getLabel?: ((node: Node) => string) | undefined;
}

/** What is left of a tree when somebody searches in it. */
export interface TreeViewSearch<Node> {
  /** The nodes at the top that are left. */
  nodes: readonly Node[];
  /** By the id of a node, the children that are left. A node that isn't in it has kept all of them. */
  children: ReadonlyMap<string, readonly Node[]>;
  /** What has to be open so that every match is seen. */
  expanded: string[];
  /** How many nodes match. */
  count: number;
}

/**
 * Searches the names in a tree: what matches stays, with all that it stands in and all that is in it.
 * Children that haven't been loaded can't be found.
 */
export function searchTreeView<Node>(
  nodes: readonly Node[],
  query: string,
  {
    getLabel = (node) => (node as TreeNode).label,
    getId = (node) => (node as TreeNode).id,
    getChildren = (node) => (node as TreeNode).children as readonly Node[] | undefined,
    hasChildren,
    locale,
  }: TreeViewSearchOptions<Node> = {},
): TreeViewSearch<Node> {
  const rows = flattenTree<Node>(nodes, { expanded: true, getId, getChildren, hasChildren });
  const matches = new Set<string>();
  /** Those that match, and all below them. */
  const whole = new Set<string>();
  for (const { id, node, parent } of rows) {
    if (findText(getLabel(node), [query], { limit: 1, locale }).length > 0) matches.add(id);
    if (matches.has(id) || (parent !== null && whole.has(parent))) whole.add(id);
  }

  /** Those with a match below them. From the end, so that children come before their parent. */
  const holds = new Set<string>();
  for (let at = rows.length - 1; at >= 0; at -= 1) {
    const { id, parent } = rows[at] as TreeRow<Node>;
    if (parent !== null && (holds.has(id) || matches.has(id))) holds.add(parent);
  }

  const top: Node[] = [];
  const children = new Map<string, Node[]>();
  for (const { id, node, parent } of rows) {
    if (!whole.has(id) && !holds.has(id)) continue;
    if (!whole.has(id)) children.set(id, []);
    if (parent === null) top.push(node);
    else children.get(parent)?.push(node);
  }
  return {
    nodes: top,
    children,
    expanded: rows.filter(({ id }) => holds.has(id)).map(({ id }) => id),
    count: matches.size,
  };
}
