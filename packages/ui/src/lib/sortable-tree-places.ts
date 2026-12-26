import { flattenTree, type TreeRow } from "./tree-data.js";

/*
 * Where a node of a tree may go: from a pointer between two rows, from a key and from a menu. Kept free
 * of "use client", as it only counts.
 */

interface Branch {
  id: string;
  children?: readonly Branch[] | undefined;
}

/** A place for a node that moves. The index counts without it, so it is its index afterwards. */
export interface TreePlace {
  /** The id of the parent, `null` at the top. */
  parent: string | null;
  index: number;
}

/** All rows of a tree, by id. */
export type TreeMap<Node> = ReadonlyMap<string, TreeRow<Node>>;

export function mapTree<Node extends Branch>(nodes: readonly Node[]): TreeMap<Node> {
  return new Map(flattenTree(nodes, { expanded: true }).map((row) => [row.id, row]));
}

/** How many levels a node has with all below it: 1 for one without children. */
export function heightOf(node: Branch): number {
  let height = 0;
  for (let level: readonly Branch[] = [node]; level.length > 0; height += 1) {
    level = level.flatMap(({ children }) => children ?? []);
  }
  return height;
}

/** How many nodes are below one. */
export const countBelow = (node: Branch): number =>
  flattenTree(node.children ?? [], { expanded: true }).length;

export interface TreeRules<Node> {
  /** The most levels there may be. */
  maxDepth?: number | undefined;
  canMove?: ((node: Node, parent: Node | null, index: number) => boolean) | undefined;
}

/** The ids of the children of a node, or of the top, in order. */
function idsIn<Node extends Branch>(nodes: readonly Node[], map: TreeMap<Node>, id: string | null) {
  const list = id === null ? nodes : (map.get(id)?.node.children ?? []);
  return list.map((child) => child.id);
}

/** What a node may do by itself, whatever way it is moved. */
export function rulesFor<Node extends Branch>(
  map: TreeMap<Node>,
  id: string,
  { maxDepth = Number.POSITIVE_INFINITY, canMove }: TreeRules<Node>,
) {
  const row = map.get(id) as TreeRow<Node>;
  const height = heightOf(row.node);
  const from: TreePlace = { parent: row.parent, index: row.position - 1 };
  const isAllowed = (place: TreePlace): boolean => {
    if (place.parent === from.parent && place.index === from.index) return true;
    const level = place.parent === null ? 1 : (map.get(place.parent)?.level ?? 0) + 1;
    // The whole branch has to fit. One that is too deep already may still move about, and up.
    if (level + height - 1 > maxDepth && level > row.level) return false;
    const parent = place.parent === null ? null : (map.get(place.parent)?.node as Node);
    return canMove?.(row.node, parent, place.index) ?? true;
  };
  return { row, from, isAllowed };
}

/** Whether a node is the other one or somewhere below it. */
function isWithin(map: TreeMap<unknown>, id: string, of: string): boolean {
  for (let at: string | null = id; at !== null; at = map.get(at)?.parent ?? null) {
    if (at === of) return true;
  }
  return false;
}

/** The rows on the page without the branch that moves. */
export const rowsWithout = <Node>(
  rows: readonly TreeRow<Node>[],
  map: TreeMap<Node>,
  id: string,
): TreeRow<Node>[] => rows.filter((row) => !isWithin(map, row.id, id));

/**
 * The place between two rows whose level is the nearest to the one asked for. The neighbours set the
 * limits: at the most a level below the row above, at the least that of the row below. `undefined` when
 * the rules allow none.
 */
export function placeBetween<Node extends Branch>(
  nodes: readonly Node[],
  map: TreeMap<Node>,
  /** Those on the page, without the branch that moves. */
  rows: readonly TreeRow<Node>[],
  /** The place stands before this row. */
  gap: number,
  id: string,
  level: number,
  isAllowed: (place: TreePlace) => boolean,
): (TreePlace & { level: number }) | undefined {
  const above = rows[gap - 1];
  const least = rows[gap]?.level ?? 1;
  const most = above ? above.level + 1 : 1;
  const others = (parent: string | null) => idsIn(nodes, map, parent).filter((it) => it !== id);
  const at = (wanted: number): TreePlace => {
    if (!above) return { parent: null, index: 0 };
    if (wanted > above.level) {
      // Into a closed one it goes to the end, where new things go: nobody sees what is in there.
      return { parent: above.id, index: above.isOpen ? 0 : others(above.id).length };
    }
    let sibling: TreeRow<Node> = above;
    while (sibling.level > wanted) sibling = map.get(sibling.parent as string) as TreeRow<Node>;
    return { parent: sibling.parent, index: others(sibling.parent).indexOf(sibling.id) + 1 };
  };
  const levels = Array.from({ length: Math.max(1, most - least + 1) }, (_, i) => least + i).sort(
    (a, b) => Math.abs(a - level) - Math.abs(b - level),
  );
  for (const each of levels) {
    const place = at(each);
    if (isAllowed(place)) return { ...place, level: each };
  }
  return undefined;
}

export type TreeMoveKey = "up" | "down" | "in" | "out" | "first" | "last" | "to";

export interface TreeMoveChoice {
  key: TreeMoveKey;
  place: TreePlace;
  /** The node it goes into or comes out of. With `"to"` it is missing for the top. */
  of?: string | undefined;
}

/** The moves of `choicesFor`, one at a time: many handles only ask whether there is any. */
function* findChoices<Node extends Branch>(
  nodes: readonly Node[],
  map: TreeMap<Node>,
  id: string,
  rules: TreeRules<Node>,
): Generator<TreeMoveChoice, void> {
  const { row, from, isAllowed } = rulesFor(map, id, rules);
  const { parent, index } = from;
  const siblings = idsIn(nodes, map, parent);
  const last = siblings.length - 1;
  const steps = (start: number, by: 1 | -1) => {
    for (let at = start; at >= 0 && at <= last; at += by) {
      if (isAllowed({ parent, index: at })) return at;
    }
    return undefined;
  };
  let [found, refused, changesLevel] = [false, false, false];
  function* offer(key: TreeMoveKey, place: TreePlace, of?: string) {
    if (isAllowed(place)) {
      found = true;
      if (key === "in" || key === "out") changesLevel = true;
      yield { key, place, of };
    } else refused = true;
  }
  const up = steps(index - 1, -1);
  if (up !== undefined) yield* offer("up", { parent, index: up });
  const down = steps(index + 1, 1);
  if (down !== undefined) yield* offer("down", { parent, index: down });
  const above = siblings[index - 1];
  if (above !== undefined) {
    yield* offer("in", { parent: above, index: idsIn(nodes, map, above).length }, above);
  }
  if (parent !== null) {
    const around = map.get(parent) as TreeRow<Node>;
    yield* offer("out", { parent: around.parent, index: around.position }, parent);
  }
  // From the second place the start is only one step away.
  if (row.position > 2 && up !== 0) yield* offer("first", { parent, index: 0 });
  if (index < last - 1 && down !== last) yield* offer("last", { parent, index: last });
  // Where the next steps are refused, one by one leads nowhere: all that take it are named instead.
  if (!changesLevel && (refused || !found)) {
    for (const to of [null, ...map.keys()]) {
      if (to === parent || (to !== null && isWithin(map, to, id))) continue;
      yield* offer("to", { parent: to, index: idsIn(nodes, map, to).length }, to ?? undefined);
    }
  }
}

type AboutNode<Node> = [
  nodes: readonly Node[],
  map: TreeMap<Node>,
  id: string,
  rules: TreeRules<Node>,
];

/** The moves that are possible without a pointer. Those the rules forbid are passed over. */
export const choicesFor = <Node extends Branch>(...about: AboutNode<Node>): TreeMoveChoice[] => [
  ...findChoices(...about),
];

/** Whether a node can move at all. */
export const hasChoice = <Node extends Branch>(...about: AboutNode<Node>): boolean =>
  !findChoices(...about).next().done;
