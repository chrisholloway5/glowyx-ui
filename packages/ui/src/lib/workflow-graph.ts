import { type LayeredPoint, type LayeredSize, layeredLayout } from "./layered-layout.js";

/** A step and where its top left corner stands. */
export interface WorkflowStep<Data = unknown> {
  id: string;
  x: number;
  y: number;
  /** Whatever your app knows of the step. */
  data?: Data | undefined;
}

/** A joint between two steps, from an exit of one to an entrance of the other. */
export interface WorkflowJoint {
  id: string;
  /** The id of the step it leaves, and that of the port if the step has more than one. */
  source: string;
  sourcePort?: string | undefined;
  /** The id of the step it leads to, and that of the port if the step has more than one. */
  target: string;
  targetPort?: string | undefined;
  label?: string | undefined;
}

/** A whole workflow. It is plain data: what `JSON.stringify` writes is all there is. */
export interface WorkflowState<Data = unknown> {
  nodes: WorkflowStep<Data>[];
  edges: WorkflowJoint[];
}

export interface ArrangeWorkflowOptions<N> {
  /** Where the flow leads. `"left"` is for pages that read from right to left. Default `"right"`. */
  direction?: "right" | "left" | "down" | undefined;
  /**
   * The size of a step, or one for all. Pass what you have measured, or tall steps overlap. Default:
   * 240 by 96, for all and for each that the function doesn't know.
   */
  sizes?: LayeredSize | ((node: N) => LayeredSize | undefined) | undefined;
  /** The least room between two steps. Default `48`. */
  gap?: number | undefined;
  /** The steps stand at multiples of this. `0` is for no grid. Default `16`. */
  grid?: number | undefined;
}

/** A WorkflowNode as wide as it is by itself, with a header and a line of text. */
const USUAL: LayeredSize = { width: 240, height: 96 };

const isPlace = ({ x, y }: LayeredPoint) => Number.isFinite(x) && Number.isFinite(y);

/** The middle of the frame round all of these, or null when there is none. */
function middleOf(places: readonly LayeredPoint[], sizes: readonly LayeredSize[]) {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  places.forEach((place, i) => {
    if (!isPlace(place)) return;
    const { width, height } = sizes[i] as LayeredSize;
    left = Math.min(left, place.x);
    top = Math.min(top, place.y);
    right = Math.max(right, place.x + width);
    bottom = Math.max(bottom, place.y + height);
  });
  return left <= right ? { x: (left + right) / 2, y: (top + bottom) / 2 } : null;
}

/**
 * Puts the steps of a workflow in order: each after those that lead to it, and those that nothing
 * joins in rows below the rest. The middle of the drawing stays where it was, to the nearest line of
 * the grid, so nothing leaps out of view, and doing it twice changes nothing more.
 *
 * It returns the nodes in the same order, and the same object for one that hasn't moved. Joints to a
 * step that is missing count for nothing.
 */
export function arrangeWorkflow<N extends WorkflowStep>(
  {
    nodes,
    edges,
  }: { nodes: readonly N[]; edges: readonly Pick<WorkflowJoint, "source" | "target">[] },
  { direction = "right", sizes, gap = 48, grid = 16 }: ArrangeWorkflowOptions<N> = {},
): N[] {
  const step = grid > 0 && Number.isFinite(grid) ? grid : 0;
  const snap = (value: number) => (step ? Math.round(value / step) * step : value);
  // Whole fields of the grid, so that moving to its lines takes nothing from the gaps.
  const fill = (value: number) => (step ? Math.ceil(value / step) * step : value);
  const room = fill(gap > 0 && Number.isFinite(gap) ? gap : 0);
  const real = nodes.map((node) => (typeof sizes === "function" ? sizes(node) : sizes) ?? USUAL);
  const size = real.map(({ width, height }) => ({ width: fill(width), height: fill(height) }));

  const known = new Set(nodes.map((node) => node.id));
  const links = edges.filter(
    ({ source, target }) => source !== target && known.has(source) && known.has(target),
  );
  const joined = new Set(links.flatMap(({ source, target }) => [source, target]));
  const flow: number[] = [];
  const loose: number[] = [];
  nodes.forEach((node, i) => {
    (joined.has(node.id) ? flow : loose).push(i);
  });

  const places: LayeredPoint[] = nodes.map(() => ({ x: 0, y: 0 }));
  const layout = layeredLayout(
    { nodes: flow.map((i) => ({ id: (nodes[i] as N).id, i })), links },
    {
      nodeSize: ({ i }) => size[i] as LayeredSize,
      direction,
      gapAcross: room,
      gapAlong: room,
    },
  );
  layout.nodes.forEach(({ x, y }, at) => {
    places[flow[at] as number] = { x, y };
  });

  // As wide as the flow, or about as wide as high when that is narrow.
  const area = loose.reduce((sum, i) => {
    const { width, height } = size[i] as LayeredSize;
    return sum + (width + room) * (height + room);
  }, 0);
  const wide = Math.max(layout.width, Math.sqrt(area));
  let [x, y, high] = [0, flow.length > 0 ? layout.height + room : 0, 0];
  for (const i of loose) {
    const { width, height } = size[i] as LayeredSize;
    if (x > 0 && x + width > wide) {
      x = 0;
      y += high + room;
      high = 0;
    }
    places[i] = { x: direction === "left" ? wide - x - width : x, y };
    x += width + room;
    high = Math.max(high, height);
  }

  // Moved to the grid before they are measured: otherwise each time would shift them a little further.
  const own = places.map((place) => ({ x: snap(place.x), y: snap(place.y) }));
  const before = middleOf(nodes, real);
  const after = middleOf(own, real);
  const shift = {
    x: before && after ? snap(before.x - after.x) : 0,
    y: before && after ? snap(before.y - after.y) : 0,
  };
  return nodes.map((node, i) => {
    const place = own[i] as LayeredPoint;
    // Adding 0 turns -0 into 0.
    const next = { x: place.x + shift.x + 0, y: place.y + shift.y + 0 };
    return next.x === node.x && next.y === node.y ? node : { ...node, ...next };
  });
}

/** The side of a step, as it is seen: a page from right to left swaps the two itself. */
export type WorkflowSide = "left" | "right" | "top" | "bottom";

/** A step's place and size. */
export interface WorkflowBox extends LayeredPoint, LayeredSize {}

export interface EdgePathOptions {
  /** The side of the step on which the joint leaves. Default `"right"`. */
  fromSide?: WorkflowSide | undefined;
  /** The side of the step at which it arrives. Default `"left"`. */
  toSide?: WorkflowSide | undefined;
  /** The step it leaves, to go round it. Without it, one of the usual size with the port in the middle. */
  fromBox?: WorkflowBox | undefined;
  /** The step it leads to, to go round it. */
  toBox?: WorkflowBox | undefined;
}

export interface EdgePath {
  /** For the `d` of an SVG path. */
  d: string;
  /** Where a label stands: the middle of the curve, or of its longest straight part. */
  label: LayeredPoint;
}

const directions: Record<WorkflowSide, LayeredPoint> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
};

/** How far a joint keeps from a step it goes round. */
const CLEAR = 24;
/** The round of its corners. */
const ROUND = 12;

const hundredth = (value: number) => Math.round(value * 100) / 100 + 0;
const write = ({ x, y }: LayeredPoint) => `${hundredth(x)} ${hundredth(y)}`;
const move = ({ x, y }: LayeredPoint, by: LayeredPoint, far: number) => ({
  x: x + by.x * far,
  y: y + by.y * far,
});
const lengthOf = (a: LayeredPoint, b: LayeredPoint) => Math.hypot(b.x - a.x, b.y - a.y);

/** A step of the usual size behind its port. */
function boxBehind(port: LayeredPoint, side: WorkflowSide): WorkflowBox {
  const { width, height } = USUAL;
  const middle = move(
    port,
    directions[side],
    side === "left" || side === "right" ? -width / 2 : -height / 2,
  );
  return { x: middle.x - width / 2, y: middle.y - height / 2, width, height };
}

/** Whether a line, which is level or upright, comes nearer to a box than half the clearance. */
function meets(a: LayeredPoint, b: LayeredPoint, box: WorkflowBox): boolean {
  const near = CLEAR / 2;
  return (
    Math.max(a.x, b.x) > box.x - near &&
    Math.min(a.x, b.x) < box.x + box.width + near &&
    Math.max(a.y, b.y) > box.y - near &&
    Math.min(a.y, b.y) < box.y + box.height + near
  );
}

/** The way with right angles that is clear of both steps, short, and has few corners. */
function wayRound(
  from: LayeredPoint,
  to: LayeredPoint,
  out: LayeredPoint,
  back: LayeredPoint,
  boxes: readonly [WorkflowBox, WorkflowBox],
): LayeredPoint[] {
  const a = move(from, out, CLEAR);
  const b = move(to, back, CLEAR);
  const lines = (start: "x" | "y", length: "width" | "height") => {
    const all = boxes.flatMap((box) => [box[start] - CLEAR, box[start] + box[length] + CLEAR]);
    const [one, two] = boxes;
    const [first, second] = one[start] < two[start] ? [one, two] : [two, one];
    const end = first[start] + first[length];
    // Between the two, when there is room.
    if (second[start] - end >= CLEAR) all.push((end + second[start]) / 2);
    return all;
  };
  const xs = lines("x", "width");
  const ys = lines("y", "height");
  const ways: LayeredPoint[][] = [[{ x: a.x, y: b.y }], [{ x: b.x, y: a.y }]];
  for (const x of xs)
    ways.push([
      { x, y: a.y },
      { x, y: b.y },
    ]);
  for (const y of ys)
    ways.push([
      { x: a.x, y },
      { x: b.x, y },
    ]);
  for (const x of xs) {
    for (const y of ys) {
      ways.push([
        { x, y: a.y },
        { x, y },
        { x: b.x, y },
      ]);
      ways.push([
        { x: a.x, y },
        { x, y },
        { x, y: b.y },
      ]);
    }
  }
  let best: LayeredPoint[] = [];
  let least = Infinity;
  for (const way of ways) {
    const points = [a, ...way, b];
    let cost = 0;
    points.forEach((point, i) => {
      const last = points[i - 1];
      if (!last || lengthOf(last, point) === 0) return;
      cost += lengthOf(last, point) + CLEAR;
      for (const box of boxes) if (meets(last, point, box)) cost += 1e6;
    });
    if (cost < least) {
      least = cost;
      best = points;
    }
  }
  // Only the points where it turns.
  const turns: LayeredPoint[] = [];
  for (const point of [from, ...best, to]) {
    const one = turns.at(-1);
    const two = turns.at(-2);
    if (one && lengthOf(one, point) === 0) continue;
    if (
      one &&
      two &&
      ((one.x === point.x && two.x === point.x) || (one.y === point.y && two.y === point.y))
    )
      turns.pop();
    turns.push(point);
  }
  return turns;
}

/**
 * The path of a joint between two ports. A joint that leads on is one soft curve. One that leads back,
 * or to a side that faces away, goes round both steps with round corners: pass their boxes, so that
 * it knows how large they are.
 */
export function edgePath(
  from: LayeredPoint,
  to: LayeredPoint,
  { fromSide = "right", toSide = "left", fromBox, toBox }: EdgePathOptions = {},
): EdgePath {
  const out = directions[fromSide];
  const back = directions[toSide];
  const across = { x: to.x - from.x, y: to.y - from.y };
  // How far the one lies in front of the other, seen from each end.
  const ahead = across.x * out.x + across.y * out.y;
  const behind = -(across.x * back.x + across.y * back.y);
  if (ahead >= CLEAR && behind >= CLEAR) {
    const bend = Math.hypot(across.x, across.y) / 3;
    // Never further than the other end, or the curve would run into the step behind it.
    const one = move(from, out, Math.min(ahead, Math.max(ahead / 2, bend)));
    const two = move(to, back, Math.min(behind, Math.max(behind / 2, bend)));
    return {
      d: `M${write(from)}C${write(one)} ${write(two)} ${write(to)}`,
      label: {
        x: hundredth((from.x + 3 * one.x + 3 * two.x + to.x) / 8),
        y: hundredth((from.y + 3 * one.y + 3 * two.y + to.y) / 8),
      },
    };
  }

  const points = wayRound(from, to, out, back, [
    fromBox ?? boxBehind(from, fromSide),
    toBox ?? boxBehind(to, toSide),
  ]);
  let d = `M${write(from)}`;
  let longest = -1;
  let label = from;
  points.forEach((point, i) => {
    const last = points[i - 1];
    if (!last) return;
    const length = lengthOf(last, point);
    if (length > longest) {
      longest = length;
      label = { x: (last.x + point.x) / 2, y: (last.y + point.y) / 2 };
    }
    const next = points[i + 1];
    if (!next) {
      d += `L${write(point)}`;
      return;
    }
    const after = lengthOf(point, next);
    const round = Math.min(ROUND, length / 2, after / 2);
    const towards = (end: LayeredPoint, whole: number) => ({
      x: point.x + ((end.x - point.x) * round) / whole,
      y: point.y + ((end.y - point.y) * round) / whole,
    });
    d += `L${write(towards(last, length))}Q${write(point)} ${write(towards(next, after))}`;
  });
  return { d, label: { x: hundredth(label.x), y: hundredth(label.y) } };
}

export interface NearestStepOptions<N> {
  /** The size of a step, or one for all, to measure from middle to middle. Default: from corner to corner. */
  sizes?: LayeredSize | ((node: N) => LayeredSize | undefined) | undefined;
}

/**
 * The step an arrow key goes to from the one with this id, or `null` when there is none that way. It
 * looks in a cone of 45 degrees to each side, where the distance across counts double: by the plain
 * distance a key would jump past a neighbour. The four cones cover the whole plane, so a step with
 * others round it is never a dead end.
 */
export function nearestStep<N extends WorkflowStep>(
  nodes: readonly N[],
  id: string,
  direction: "left" | "right" | "up" | "down",
  { sizes }: NearestStepOptions<N> = {},
): N | null {
  const middle = (node: N): LayeredPoint => {
    const { width, height } = (typeof sizes === "function" ? sizes(node) : sizes) ?? {
      width: 0,
      height: 0,
    };
    return { x: node.x + width / 2, y: node.y + height / 2 };
  };
  const from = nodes.find((node) => node.id === id);
  if (!from) return null;
  const start = middle(from);
  const way = directions[direction === "up" ? "top" : direction === "down" ? "bottom" : direction];
  let best: N | null = null;
  let least = Infinity;
  for (const node of nodes) {
    if (node.id === id) continue;
    const { x, y } = middle(node);
    const along = (x - start.x) * way.x + (y - start.y) * way.y;
    const across = Math.abs((x - start.x) * way.y) + Math.abs((y - start.y) * way.x);
    if (!(along > 0) || across > along) continue;
    if (along + 2 * across < least) {
      least = along + 2 * across;
      best = node;
    }
  }
  return best;
}
