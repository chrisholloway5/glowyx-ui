/**
 * Auto layout as Figma does it, for the stand-in: how wide and high a frame and its children come out,
 * and where the children lie. Only what the kit uses: rows and columns, no wrapping, no grids.
 */
import type { StandInFrame, StandInNode, StandInText } from "./nodes.ts";

type Axis = 0 | 1;
const sizings = ["layoutSizingHorizontal", "layoutSizingVertical"] as const;

const isFrame = (node: StandInNode): node is StandInFrame => "layoutMode" in node;
const isText = (node: StandInNode): node is StandInText => node.type === "TEXT";
const flows = (frame: StandInFrame, child: StandInNode) =>
  frame.layoutMode !== "NONE" && child.layoutPositioning !== "ABSOLUTE";
const axisOf = (frame: StandInFrame): Axis => (frame.layoutMode === "HORIZONTAL" ? 0 : 1);

/** Paddings, and lines where they count: before and after the children along one way. */
function edges(frame: StandInFrame, axis: Axis): [number, number] {
  const counts =
    frame.strokesIncludedInLayout && frame.strokeAlign === "INSIDE" && frame.strokes.length > 0;
  const line = (weight: number) => (counts ? weight : 0);
  return axis === 0
    ? [
        frame.paddingLeft + line(frame.strokeLeftWeight),
        frame.paddingRight + line(frame.strokeRightWeight),
      ]
    : [
        frame.paddingTop + line(frame.strokeTopWeight),
        frame.paddingBottom + line(frame.strokeBottomWeight),
      ];
}

/** Gives a node, and all in it that flows, its size along one way. `given` is what a parent stretches it to. */
function measure(node: StandInNode, axis: Axis, given?: number): number {
  const sizing = node[sizings[axis]];
  let length = given ?? node.sizes[axis];
  if (isText(node) && sizing === "HUG") length = node.natural(axis);
  if (isFrame(node) && node.layoutMode !== "NONE") {
    const flow = node.children.filter((child) => flows(node, child));
    const [before, after] = edges(node, axis);
    const main = axisOf(node) === axis;
    const own = flow.map((child) => (child[sizings[axis]] === "FILL" ? 0 : measure(child, axis)));
    const sum = own.reduce((all, each) => all + each, 0);
    const between = node.primaryAxisAlignItems === "SPACE_BETWEEN" && sizing !== "HUG";
    const gaps = between ? 0 : node.itemSpacing * Math.max(0, flow.length - 1);
    if (sizing === "HUG") length = before + (main ? sum + gaps : Math.max(0, ...own)) + after;
    if (axis === 1 && node.minHeight !== null) length = Math.max(length, node.minHeight);
    const room = Math.max(0, length - before - after);
    const filling = flow.filter((child) => child[sizings[axis]] === "FILL");
    const share = main ? Math.max(0, room - sum - gaps) / Math.max(1, filling.length) : room;
    for (const child of filling) measure(child, axis, share);
  }
  node.takeSize(axis, length);
  return length;
}

function place(node: StandInNode): void {
  if (!isFrame(node)) return;
  const flow = node.children.filter((child) => flows(node, child));
  if (flow.length > 0) {
    const axis = axisOf(node);
    const across = (1 - axis) as Axis;
    const [before, after] = edges(node, axis);
    const [near, far] = edges(node, across);
    const room = node.sizes[axis] - before - after;
    const sum = flow.reduce((all, child) => all + child.sizes[axis], 0);
    const free = room - sum - node.itemSpacing * (flow.length - 1);
    const align = node.primaryAxisAlignItems;
    const gap =
      align !== "SPACE_BETWEEN"
        ? node.itemSpacing
        : flow.length > 1
          ? Math.max(0, (room - sum) / (flow.length - 1))
          : 0;
    let at = before + (align === "CENTER" ? free / 2 : align === "MAX" ? free : 0);
    const share = { MIN: 0, CENTER: 0.5, MAX: 1, BASELINE: 0 }[node.counterAxisAlignItems];
    for (const child of flow) {
      const left = node.sizes[across] - near - far - child.sizes[across];
      const spot: [number, number] = [0, 0];
      spot[axis] = at;
      spot[across] = near + left * share;
      child.takePlace(spot);
      at += child.sizes[axis] + gap;
    }
  }
  for (const child of node.children) {
    if (flows(node, child)) place(child);
    else if (child.stale) lay(child);
  }
}

/** Lays out a node that no auto layout above it moves, and everything in it. */
export function lay(node: StandInNode): void {
  measure(node, 0);
  measure(node, 1);
  place(node);
  node.stale = false;
}
