/**
 * Takes out what a frame cuts off whole: the rows of a long list that nobody has scrolled to. In a browser
 * they can be scrolled to, in a design they are layers that nobody ever sees.
 */
import type { KitFrame, KitNode } from "../../apps/figma/src/kit.ts";
import type { Rect } from "./page/read.ts";

/** What may stand out of a layer: a ring, a shadow. */
const NEAR = 16;

const lies = ({ x, y, width, height }: KitNode, [left, top, wide, high]: Rect): boolean =>
  x + width > left - NEAR &&
  y + height > top - NEAR &&
  x < left + wide + NEAR &&
  y < top + high + NEAR;
const within = ({ x, y }: KitNode, [left, top, wide, high]: Rect): Rect => [
  left - x,
  top - y,
  wide,
  high,
];

/** A column without its first rows, which is lower and shorter by as much as they took. */
function lowered(column: KitFrame, first: KitNode): KitFrame {
  const less = first.y - (column.layout?.padding[0] ?? 0);
  if (less < 0.5) return column;
  return {
    ...column,
    y: column.y + less,
    height: column.height - less,
    children: column.children.map((child) => ({ ...child, y: child.y - less })),
  };
}

function seen(node: KitNode, room: Rect | undefined, isFree: boolean): KitNode {
  if (node.kind !== "frame") return node;
  const own: Rect | undefined = node.clips ? [0, 0, node.width, node.height] : room;
  if (!own) {
    const children = node.children.map((child) => seen(child, undefined, isLoose(node, child)));
    return { ...node, children };
  }
  // A mask is needed for what lies over it, wherever it lies itself.
  if (node.children.some(({ masks }) => masks)) return node;
  const { layout } = node;
  const isColumn = layout?.direction === "VERTICAL";
  // The layers of a row or a column give it its other measure where it has none of its own.
  const isFirm = layout?.main === "MIN" && (isColumn ? node.across : node.down) !== "HUG";
  const flow = node.children.filter((child) => !isLoose(node, child));
  const shown = flow.map((child) => lies(child, own));
  const [from, to] = [shown.indexOf(true), shown.lastIndexOf(true)];
  const lowers = isColumn && isFree && isFirm && from > 0;
  // The last of them may go, and the first ones of a column that can be put lower.
  const isKept = (child: KitNode) => {
    if (isLoose(node, child)) return lies(child, own);
    const at = flow.indexOf(child);
    return !isFirm || from < 0 || (at <= to && (at >= from || !lowers));
  };
  const children = node.children
    .filter(isKept)
    .map((child) => seen(child, within(child, own), isLoose(node, child)));
  if (children.length === 0) return node;
  const less: KitFrame = { ...node, children };
  const first = flow[from];
  return lowers && first ? lowered(less, first) : less;
}

const isLoose = (parent: KitFrame, child: KitNode) => !parent.layout || child.loose === true;

/** A variant without the layers that a frame in it cuts off whole. */
export const withoutHidden = (node: KitFrame): KitFrame => seen(node, undefined, false) as KitFrame;
