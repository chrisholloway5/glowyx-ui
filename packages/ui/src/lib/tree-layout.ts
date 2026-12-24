import { round } from "./chart-utils.js";
import type { HierarchyNode, HierarchyRecord } from "./hierarchy-data.js";

/**
 * Where a tree grows to: "right" and "down" from one side, "both" with the first half of the root's branches to the
 * right and the others to the left, "radial" in rings around the root, clockwise from the top.
 */
export type TreeDirection = "right" | "down" | "both" | "radial";

export interface TreeLayoutOptions<T = HierarchyNode> {
  /** How large a node is drawn, in px. Each may have a size of its own. */
  nodeSize: (node: HierarchyRecord<T>) => { width: number; height: number };
  /** The least space between neighbours of one level, across the way the tree grows. */
  gapAcross: number;
  /** The space between one level and the next, where the lines are. */
  gapAlong: number;
  /** Default "right". */
  direction?: TreeDirection | undefined;
  /** "tidy" has every node at its own level; "leaves" lines up the nodes without children at the last. Default "tidy". */
  align?: "tidy" | "leaves" | undefined;
  /** Whether a node's children are in the drawing. Default: all are. */
  isOpen?: ((node: HierarchyRecord<T>) => boolean) | undefined;
}

/** A node's box, measured from the start and the top of the whole. */
export interface TreePlace<T = HierarchyNode> {
  id: string;
  node: HierarchyRecord<T>;
  /** Where its line comes from: null for the node that the drawing starts with. */
  parent: TreePlace<T> | null;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TreeLayout<T = HierarchyNode> {
  /** Parents come before their children, in the order of the records. */
  places: TreePlace<T>[];
  /** The size of the whole. */
  width: number;
  height: number;
}

interface Spot<T> {
  node: HierarchyRecord<T>;
  width: number;
  height: number;
  /** Its size across the way the tree grows. */
  span: number;
  parent: Spot<T> | null;
  children: Spot<T>[];
  row: number;
  /** The middle of it, across. First from its parent's middle, then from the root's. */
  at: number;
}

/**
 * How far a branch reaches to either side of its top node's middle, row by row. The rows are kept from the last to the
 * first, so that a parent's is added at the end; the shifts move a whole side without touching its rows.
 */
interface Outline {
  before: number[];
  after: number[];
  beforeShift: number;
  afterShift: number;
}

/**
 * Puts the nodes of `spots`, parents before children, next to each other from one side: each branch as near to the one
 * before it as their outlines allow. `sign` -1 starts at the other side. The result is in `at`, from the root's middle.
 */
function pack<T>(spots: readonly Spot<T>[], gap: number, lastRow: number, sign: 1 | -1): void {
  const outlines = new Map<Spot<T>, Outline>();
  const last = <N>(list: readonly N[], back: number) => list[list.length - back] as N;

  for (let i = spots.length - 1; i >= 0; i--) {
    const spot = spots[i] as Spot<T>;
    const half = spot.span / 2;
    const children = sign === 1 ? spot.children : [...spot.children].reverse();
    let all: Outline = { before: [], after: [], beforeShift: 0, afterShift: 0 };
    let shift = 0;
    for (const child of children) {
      const next = outlines.get(child) as Outline;
      outlines.delete(child);
      const rows = Math.min(all.after.length, next.before.length);
      if (rows === 0) {
        all = next;
        child.at = 0;
        continue;
      }
      shift = Number.NEGATIVE_INFINITY;
      for (let row = 1; row <= rows; row++) {
        const end = last(all.after, row) + all.afterShift;
        shift = Math.max(shift, end - last(next.before, row) - next.beforeShift + gap);
      }
      child.at = shift;
      // Writes the rows of the shorter one into the longer, so that a tree takes as many steps as it has nodes.
      if (next.after.length > rows) {
        for (let row = 1; row <= rows; row++) {
          next.before[next.before.length - row] =
            last(all.before, row) + all.beforeShift - next.beforeShift - shift;
        }
        all.before = next.before;
        all.beforeShift = next.beforeShift + shift;
        all.after = next.after;
        all.afterShift = next.afterShift + shift;
      } else {
        for (let row = 1; row <= rows; row++) {
          all.after[all.after.length - row] =
            last(next.after, row) + next.afterShift + shift - all.afterShift;
        }
      }
    }
    if (children.length > 0) {
      const middle = shift / 2;
      for (const child of children) child.at = sign * (child.at - middle);
      all.beforeShift -= middle;
      all.afterShift -= middle;
    } else {
      // A leaf moved to the last row keeps the way there free, or its line would run under another node.
      const first = spot.parent ? spot.parent.row + 1 : 0;
      for (let row = lastRow; row > first; row--) {
        all.before.push(-half);
        all.after.push(half);
      }
    }
    all.before.push(-half - all.beforeShift);
    all.after.push(half - all.afterShift);
    outlines.set(spot, all);
  }
  for (const spot of spots) spot.at = spot.parent ? spot.parent.at + spot.at : 0;
}

/**
 * Sets `at` for a tree or a half of one. Packed from one side, small branches between two large ones would lean to it.
 * The mean of both sides leans to neither: it keeps every space that both keep, and a mirrored tree gets the mirrored
 * places.
 */
function spread<T>(spots: readonly Spot<T>[], gap: number, lastRow: number): void {
  pack(spots, gap, lastRow, -1);
  const other = spots.map(({ at }) => at);
  pack(spots, gap, lastRow, 1);
  spots.forEach((spot, i) => {
    spot.at = (spot.at + (other[i] as number)) / 2;
  });
}

/** For every row the largest of what `of` gives, 0 where a row has none. */
function largest<T>(spots: readonly Spot<T>[], of: (spot: Spot<T>) => number): number[] {
  const rows: number[] = [];
  for (const spot of spots) {
    while (rows.length <= spot.row) rows.push(0);
    rows[spot.row] = Math.max(rows[spot.row] as number, of(spot));
  }
  return rows;
}

const sizeOf = (length: number) => (Number.isFinite(length) && length > 0 ? length : 0);

/**
 * Places the nodes of a tree so that no two overlap, whatever size each has. Parents stand over the middle between
 * their first and their last child, branches of the same shape look the same wherever they are, and every level starts
 * at one line. For the right-to-left page, measure `x` from the other side.
 */
export function treeLayout<T>(
  root: HierarchyRecord<T>,
  {
    nodeSize,
    gapAcross,
    gapAlong,
    direction = "right",
    align = "tidy",
    isOpen,
  }: TreeLayoutOptions<T>,
): TreeLayout<T> {
  const across = Math.max(0, gapAcross);
  const along = Math.max(0, gapAlong);
  const spots: Spot<T>[] = [];
  const waiting: { node: HierarchyRecord<T>; parent: Spot<T> | null }[] = [
    { node: root, parent: null },
  ];
  for (let next = waiting.pop(); next; next = waiting.pop()) {
    const { node, parent } = next;
    const size = nodeSize(node);
    const width = sizeOf(size.width);
    const height = sizeOf(size.height);
    const span =
      direction === "down"
        ? width
        : direction === "radial"
          ? // Its box is never turned, so on a ring it needs as much as from corner to corner.
            Math.sqrt(width * width + height * height)
          : height;
    const row = parent ? parent.row + 1 : 0;
    const spot: Spot<T> = { node, width, height, span, parent, children: [], row, at: 0 };
    spots.push(spot);
    parent?.children.push(spot);
    if (isOpen && !isOpen(node)) continue;
    for (let i = node.children.length - 1; i >= 0; i--) {
      waiting.push({ node: node.children[i] as HierarchyRecord<T>, parent: spot });
    }
  }
  const top = spots[0] as Spot<T>;

  if (direction === "radial") return inRings(spots, across, along, align);
  if (direction !== "both") return settle(spots, side(spots, 1));

  // By their number and not by their size, so that no branch changes sides when another one is opened.
  const right = Math.ceil(top.children.length / 2);
  // The records are in the order of the drawing, so the second half is one run at the end of the list.
  const turn = top.children[right] ? spots.indexOf(top.children[right]) : spots.length;
  const halves = [spots.slice(1, turn), spots.slice(turn)];
  const starts = new Map<Spot<T>, number>();
  halves.forEach((half, i) => {
    const middle: Spot<T> = {
      ...top,
      children: i === 0 ? top.children.slice(0, right) : top.children.slice(right),
    };
    for (const child of middle.children) child.parent = middle;
    for (const [spot, start] of side([middle, ...half], i === 0 ? 1 : -1)) starts.set(spot, start);
  });
  starts.set(top, 0);
  return settle(spots, starts);

  /** Sets `at` for a tree that grows one way, and says where each node starts along it, the root's start being 0. */
  function side(tree: readonly Spot<T>[], sign: 1 | -1): Map<Spot<T>, number> {
    const lengthOf = (spot: Spot<T>) => (direction === "down" ? spot.height : spot.width);
    const last = lineUp(tree, align);
    spread(tree, across, align === "leaves" ? last : 0);
    const starts: number[] = [];
    let start = 0;
    for (const length of largest(tree, lengthOf)) {
      starts.push(start);
      start += length + along;
    }
    return new Map(
      tree.map((spot) => {
        const from = starts[spot.row] as number;
        // To the left, a row is lined up at the side of its parents too.
        return [spot, sign === 1 ? from : lengthOf(tree[0] as Spot<T>) - from - lengthOf(spot)];
      }),
    );
  }

  function settle(all: readonly Spot<T>[], starts: ReadonlyMap<Spot<T>, number>): TreeLayout<T> {
    return measured(
      all.map((spot): TreePlace<T> => {
        const { node, width, height, at } = spot;
        const from = starts.get(spot) as number;
        const [x, y] = direction === "down" ? [at - width / 2, from] : [from, at - height / 2];
        return { id: node.id, node, parent: null, x, y, width, height };
      }),
    );
  }
}

/** Moves the leaves to the last row if they are to be lined up there, and gives that row. */
function lineUp<T>(spots: readonly Spot<T>[], align: "tidy" | "leaves"): number {
  let last = 0;
  for (const { row } of spots) last = Math.max(last, row);
  if (align === "leaves") {
    for (const spot of spots) if (spot.children.length === 0 && spot.parent) spot.row = last;
  }
  return last;
}

function inRings<T>(
  spots: readonly Spot<T>[],
  across: number,
  along: number,
  align: "tidy" | "leaves",
): TreeLayout<T> {
  const last = lineUp(spots, align);
  spread(spots, across, align === "leaves" ? last : 0);

  // The width of the tidy tree goes once round. After the last node comes the first again, a gap away.
  let from = Number.POSITIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;
  let first = Number.POSITIVE_INFINITY;
  for (const { at, span } of spots) {
    from = Math.min(from, at - span / 2);
    to = Math.max(to, at + span / 2);
    first = Math.min(first, at);
  }
  const around = to - from + across;
  const turn = (length: number) => (around > 0 ? length / around : 0) * 2 * Math.PI;

  const rows: Spot<T>[][] = [];
  for (const spot of spots) {
    while (rows.length <= spot.row) rows.push([]);
    rows[spot.row]?.push(spot);
  }
  const widest = largest(spots, ({ span }) => span);
  const radii: number[] = [];
  rows.forEach((row, i) => {
    if (i === 0) {
      radii.push(0);
      return;
    }
    const wide = widest[i] as number;
    const inner = (radii[i - 1] as number) + ((widest[i - 1] as number) + wide) / 2 + along;
    // Wide enough round for the two that are nearest to each other to stand as far apart as any two may have to.
    let nearest = Math.PI;
    if (row.length > 1) {
      nearest = turn(around - ((row[row.length - 1] as Spot<T>).at - (row[0] as Spot<T>).at));
      for (let k = 1; k < row.length; k++) {
        nearest = Math.min(nearest, turn((row[k] as Spot<T>).at - (row[k - 1] as Spot<T>).at));
      }
    }
    const needed =
      nearest > 0 ? (wide + across) / (2 * Math.sin(Math.min(nearest, Math.PI) / 2)) : 0;
    radii.push(row.length > 1 ? Math.max(inner, needed) : inner);
  });

  return measured(
    spots.map(({ node, width, height, row, at }): TreePlace<T> => {
      const angle = turn(at - first);
      const radius = radii[row] as number;
      const x = radius * Math.sin(angle) - width / 2;
      const y = -radius * Math.cos(angle) - height / 2;
      return { id: node.id, node, parent: null, x, y, width, height };
    }),
  );
}

/** Links the places, moves them to where the whole starts at 0, and measures it. */
function measured<T>(places: TreePlace<T>[]): TreeLayout<T> {
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const { x, y, width, height } of places) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x + width);
    bottom = Math.max(bottom, y + height);
  }
  const placeOf = new Map(places.map((place) => [place.node, place]));
  for (const place of places) {
    place.parent = (place.node.parent && placeOf.get(place.node.parent)) ?? null;
    // Rounded, since engines differ in the last digits of a sine.
    place.x = round(place.x - left);
    place.y = round(place.y - top);
  }
  return { places, width: round(right - left), height: round(bottom - top) };
}
