import type { HierarchyMark, HierarchyNode, HierarchyRecord } from "./hierarchy-data.js";

export interface TreemapOptions {
  /** The size of the whole, in px. */
  width: number;
  height: number;
  /** The space between neighbours. The outer edges of a branch stay its own. Default 0. */
  gap?: number | undefined;
  /** What an open branch keeps free at its top for its name. Default 0. */
  header?: number | undefined;
  /** How many levels to draw below the node. Default all. */
  levels?: number | undefined;
  /** A box narrower or lower than this is merged with the ones smaller than itself. Default 1. */
  least?: number | undefined;
}

/** A box of the treemap, measured from the start and the top of the whole. */
export type TreemapBox<T = HierarchyNode> = HierarchyMark<T> & {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Whether its children are drawn inside. A branch that is too small or too deep for them stays shut. */
  open: boolean;
  /** What it keeps free at its top: `header`, or 0 where it is shut or too low for one. */
  header: number;
};

interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Squares off `values`, the largest first, in `area`, where `whole` would fill all of it. Rows go along the shorter
 * side, and each takes values for as long as its worst box gets nearer to a square.
 */
function squarify(values: readonly number[], whole: number, area: Area): Area[] {
  const boxes: Area[] = [];
  let { x, y, width, height } = area;
  // Shares and not values, so that neither the largest numbers nor the smallest leave what a number can hold.
  const surface = width * height;
  const sizes = values.map((value) => (value / whole) * surface);
  let start = 0;
  while (start < sizes.length) {
    const side = Math.min(width, height);
    const largest = sizes[start] as number;
    let sum = largest;
    let end = start + 1;
    const worst = (total: number, smallest: number) =>
      Math.max(
        (side * side * largest) / (total * total),
        (total * total) / (side * side * smallest),
      );
    for (; end < sizes.length; end++) {
      const next = sizes[end] as number;
      if (!(worst(sum + next, next) <= worst(sum, sizes[end - 1] as number))) break;
      sum += next;
    }
    const upright = width >= height;
    const depth = side > 0 ? Math.min(sum / side, upright ? width : height) : 0;
    let at = 0;
    for (let i = start; i < end; i++) {
      const from = (at / sum) * side || 0;
      at += sizes[i] as number;
      // The last one ends where the row does, whatever the sum lost on the way.
      const length = (i === end - 1 ? side : (at / sum) * side || 0) - from;
      boxes.push(
        upright
          ? { x, y: y + from, width: depth, height: length }
          : { x: x + from, y, width: length, height: depth },
      );
    }
    if (upright) {
      x += depth;
      width -= depth;
    } else {
      y += depth;
      height -= depth;
    }
    start = end;
  }
  return boxes;
}

/**
 * Fits a branch into a rectangle: every node a box, as near to a square as its neighbours allow, whose area follows its
 * value. Parents come before their children, the first is the node itself at level 0, and siblings go from large to
 * small, equal ones in the order of the records. Nodes without a value have no box, and what a branch has beyond its
 * children stays free at the end of it. Where a box would be too small to see, it and all the smaller ones beside it
 * share one, which may still be smaller than `least`: its area is true too.
 *
 * With a gap, the area counts half of the space around a box.
 */
export function treemapLayout<T>(
  node: HierarchyRecord<T>,
  {
    width,
    height,
    gap = 0,
    header = 0,
    levels = Number.POSITIVE_INFINITY,
    least = 1,
  }: TreemapOptions,
): TreemapBox<T>[] {
  if (!(width > 0 && height > 0 && node.value > 0)) return [];
  const space = Math.max(0, gap);
  const tooSmall = (wide: number, high: number) => wide < least || high < least;
  const boxes: TreemapBox<T>[] = [];

  /** The boxes of a branch's children, or none where it has to stay shut. */
  const fill = (record: HierarchyRecord<T>, level: number, area: Area): TreemapBox<T>[] => {
    const shown = record.children.filter((child) => child.value > 0);
    if (shown.length === 0 || !(area.width > 0 && area.height > 0)) return [];
    // Sorting is stable, so equal ones keep their order.
    shown.sort((a, b) => b.value - a.value);
    // Every box is laid out with a gap at its end and its bottom, which it then gives up.
    const wide = { ...area, width: area.width + space, height: area.height + space };
    const sumFrom = (index: number) =>
      // Never more than the branch, not even by the noise of adding.
      Math.min(
        record.value,
        shown.slice(index).reduce((sum, child) => sum + child.value, 0),
      );

    let kept = shown.length;
    let places: Area[] = [];
    // Merging moves the others, so it goes on until all of them can be seen. Every round keeps fewer.
    for (;;) {
      const values = shown.slice(0, kept).map((child) => child.value);
      if (kept < shown.length) values.push(sumFrom(kept));
      places = squarify(values, record.value, wide);
      const first = places
        .slice(0, kept)
        .findIndex((box) => tooSmall(box.width - space, box.height - space));
      // The last one alone has nothing to be merged with, and stays what it is.
      if (first < 0 || first === shown.length - 1) break;
      kept = first;
    }
    // A branch that could say no more than how many it holds says its own name instead.
    if (kept === 0 && level > 1) return [];

    return places.map((place, i): TreemapBox<T> => {
      const box = {
        level,
        x: place.x,
        y: place.y,
        width: Math.max(0, place.width - space),
        height: Math.max(0, place.height - space),
        open: false,
        header: 0,
      };
      if (i < kept) {
        const child = shown[i] as HierarchyRecord<T>;
        return { ...box, id: child.id, value: child.value, node: child, merged: null };
      }
      const merged = shown.slice(kept);
      return { ...box, id: `${record.id}//rest`, value: sumFrom(kept), node: null, merged };
    });
  };

  const waiting: TreemapBox<T>[] = [
    {
      id: node.id,
      value: node.value,
      level: 0,
      node,
      merged: null,
      x: 0,
      y: 0,
      width,
      height,
      open: false,
      header: 0,
    },
  ];
  for (let box = waiting.pop(); box; box = waiting.pop()) {
    boxes.push(box);
    if (!box.node || !(box.level < levels)) continue;
    // What is inside it would be smaller still.
    if (box.level > 0 && tooSmall(box.width, box.height)) continue;
    // The node itself has its name above the chart. Below a header has to be as much room as it takes.
    const top = box.level > 0 && box.height >= 2 * header ? Math.max(0, header) : 0;
    const inside = fill(box.node, box.level + 1, {
      x: box.x,
      y: box.y + top,
      width: box.width,
      height: box.height - top,
    });
    if (inside.length === 0) continue;
    box.open = true;
    box.header = top;
    for (let i = inside.length - 1; i >= 0; i--) waiting.push(inside[i] as TreemapBox<T>);
  }
  return boxes;
}
