/** What an Org Chart draws, read once from its nodes. Kept free of "use client" for any module. */
import { flattenTree, type TreeNode, treeFromParents } from "./tree-data.js";

export interface OrgChartPerson<Node> {
  id: string;
  node: Node;
  label: string;
  /** 1 at the top. */
  level: number;
  parent: string | null;
  /** The team, those who stand below each other first. */
  people: OrgChartPerson<Node>[];
  /** How many of the team, from the first on, stand below each other. */
  stacked: number;
  /** How many there are below, at all levels. */
  count: number;
}

export interface ReadOrgChartOptions<Node> {
  getId?: ((node: Node) => string | number) | undefined;
  getChildren?: ((node: Node) => readonly Node[] | undefined) | undefined;
  getParentId?: ((node: Node) => string | number | null | undefined) | undefined;
  getLabel?: ((node: Node) => string) | undefined;
  stackLeaves: boolean;
}

/**
 * Somebody who is met twice, as in a loop, is there once: tree-data leaves out the second and says so.
 * Nothing here calls itself, so that a long chain is no trouble.
 */
export function readOrgChart<Node>(
  nodes: readonly Node[],
  { getId, getChildren, getParentId, getLabel, stackLeaves }: ReadOrgChartOptions<Node>,
): { top: OrgChartPerson<Node>[]; all: ReadonlyMap<string, OrgChartPerson<Node>> } {
  const idOf = (node: Node) => (getId ? getId(node) : (node as TreeNode).id);
  const labelOf = (node: Node) => (getLabel ? getLabel(node) : (node as TreeNode).label);
  const rows = getParentId
    ? flattenTree(treeFromParents(nodes, idOf, getParentId, labelOf), { expanded: true }).map(
        (row) => ({ ...row, node: row.node.data }),
      )
    : flattenTree(nodes, {
        expanded: true,
        getId: (node) => String(idOf(node)),
        getChildren: getChildren ?? ((node) => (node as TreeNode).children as readonly Node[]),
      });

  const top: OrgChartPerson<Node>[] = [];
  const all = new Map<string, OrgChartPerson<Node>>();
  for (const { id, node, level, parent } of rows) {
    const person = {
      id,
      node,
      label: labelOf(node),
      level,
      parent,
      people: [],
      stacked: 0,
      count: 0,
    };
    all.set(id, person);
    (parent === null ? top : (all.get(parent)?.people ?? top)).push(person);
  }
  // From the last one up: everybody comes after the one above them.
  for (const person of [...all.values()].reverse()) {
    const { people } = person;
    for (const each of people) person.count += each.count + 1;
    if (!stackLeaves) continue;
    const alone = people.filter((each) => each.people.length === 0);
    // One alone beside teams needs no column with a line at its side.
    if (alone.length === people.length || alone.length > 1) {
      person.stacked = alone.length;
      person.people = [...alone, ...people.filter((each) => each.people.length > 0)];
    }
  }
  return { top, all };
}
