import { type CSSProperties, type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type Point, round } from "../../lib/chart-utils.js";

/** Room left free at a link's ends, along the link: `headLength` where a head stands, and a round node's radius. */
export interface LinkEnds {
  /** Default 0. */
  start?: number | undefined;
  /** Default 0. */
  end?: number | undefined;
}

export interface LinkPathOptions extends LinkEnds {
  /** "elbow" has right angles. Default "curve". */
  line?: "curve" | "elbow" | "straight" | undefined;
  /** The way the diagram grows, along which a curve and an elbow leave and arrive. Default "right". */
  direction?: "right" | "left" | "down" | undefined;
  /** The corners of an elbow. Default 8. */
  radius?: number | undefined;
  /**
   * How far the middle of a straight line moves to its left, seen the way it goes. So with one value the links there
   * and back between two nodes bend apart. Default 0.
   */
  bend?: number | undefined;
}

/** "arrow" is solid, "open" two strokes. "one" and "many" say how many rows of a table a relation joins. */
export type HeadKind = "arrow" | "open" | "one" | "many";

/** How long every head is. A link ends this much before the box, and the head's tip touches it. */
export const headLength = 8;

/** A link's look: 1.5px at every zoom. Its head takes the same colour. The path needs a data-slot of the diagram's. */
export const linkClasses =
  "fill-none stroke-[1.5px] stroke-muted-foreground [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]";

const finite = (point: Point) => Number.isFinite(point.x) && Number.isFinite(point.y);
const write = ({ x, y }: Point) => `${round(x)} ${round(y)}`;
const distance = (a: Point, b: Point) => Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2);
/** A length nobody gave, or that isn't one, is 0. */
const length = (value: number | undefined) =>
  value !== undefined && value > 0 && Number.isFinite(value) ? value : 0;

/** The point `by` away from `from` on the way to `to`. */
function towards(from: Point, to: Point, by: number): Point {
  const way = distance(from, to);
  if (way === 0) return from;
  return { x: from.x + ((to.x - from.x) / way) * by, y: from.y + ((to.y - from.y) / way) * by };
}

/** Whether the way from a to c runs straight on through b. */
const inLine = (a: Point, b: Point, c: Point) =>
  distance(a, b) + distance(b, c) - distance(a, c) < 1e-9 * distance(a, c);

/**
 * An SVG path through the points of a route, with round corners. Where a step is short its corners are smaller. A head
 * needs a last step longer than itself.
 */
export function roundedRoute(points: readonly Point[], radius = 8, ends: LinkEnds = {}): string {
  if (!points.every(finite)) return "";
  const way: Point[] = [];
  for (const point of points) {
    const [before, corner] = way.slice(-2);
    // A point given twice is no step, and one in the middle of a straight line no corner.
    if (way.length > 0 && distance(way.at(-1) as Point, point) === 0) continue;
    if (before && corner && inLine(before, corner, point)) way.pop();
    way.push(point);
  }
  const steps = way.length - 1;
  if (steps < 1) return "";
  // The ends give way first, but never so far that the last step turns round and its head with it.
  const [first, second] = way as [Point, Point];
  const last = way[steps] as Point;
  const room = distance(first, second) - (steps === 1 ? length(ends.end) : 0);
  const start = towards(first, second, Math.max(0, Math.min(length(ends.start), room - 0.5)));
  const beforeLast = steps === 1 ? start : (way[steps - 1] as Point);
  const end = towards(
    last,
    beforeLast,
    Math.max(0, Math.min(length(ends.end), distance(beforeLast, last) - 0.5)),
  );
  way[0] = start;
  way[steps] = end;

  let path = `M${write(start)}`;
  for (let i = 1; i < steps; i++) {
    const [a, corner, b] = way.slice(i - 1, i + 2) as [Point, Point, Point];
    // Two corners share a step between them. The first and the last step have one.
    // A little of the last is left straight, for a head to point along.
    const before = distance(a, corner) / (i === 1 ? 1 : 2);
    const after = i === steps - 1 ? distance(corner, b) - 0.5 : distance(corner, b) / 2;
    const cut = Math.max(0, Math.min(length(radius), before, after));
    const from = towards(corner, a, cut);
    path += `L${write(from)}`;
    if (cut > 0) path += `Q${write(corner)} ${write(towards(corner, b, cut))}`;
  }
  return `${path}L${write(end)}`;
}

/**
 * An SVG path from one point to another, or "" when they are the same or aren't numbers. Without a bend each line runs
 * through the middle between the two, so `placeLabels` takes `[from, to]` as its route.
 */
export function linkPath(from: Point, to: Point, options: LinkPathOptions = {}): string {
  const { line = "curve", direction = "right", radius, bend = 0, start, end } = options;
  if (!finite(from) || !finite(to) || distance(from, to) === 0) return "";
  if (line === "straight") {
    if (!bend || !Number.isFinite(bend)) return roundedRoute([from, to], 0, { start, end });
    const way = distance(from, to);
    // A curve comes half as far as the point that pulls it.
    const pull = {
      x: (from.x + to.x) / 2 + ((to.y - from.y) / way) * bend * 2,
      y: (from.y + to.y) / 2 - ((to.x - from.x) / way) * bend * 2,
    };
    const most = distance(from, pull) - 0.5;
    const a = towards(from, pull, Math.min(length(start), most));
    const b = towards(to, pull, Math.min(length(end), most));
    return `M${write(a)}Q${write(pull)} ${write(b)}`;
  }
  const down = direction === "down";
  const point = (along: number, across: number): Point =>
    down ? { x: across, y: along } : { x: along, y: across };
  const [a, aAcross] = down ? [from.y, from.x] : [from.x, from.y];
  const [b, bAcross] = down ? [to.y, to.x] : [to.x, to.y];
  if (line === "elbow") {
    const middle = (a + b) / 2;
    return roundedRoute([from, point(middle, aAcross), point(middle, bAcross), to], radius, {
      start,
      end,
    });
  }
  // Where both are level, the way the diagram grows decides.
  const sign = Math.sign(b - a) || (direction === "left" ? -1 : 1);
  const first = a + sign * length(start);
  const last = b - sign * length(end);
  // Never less than a head, so that it points at the box however near the two are.
  const pull = sign * Math.max(headLength, ((last - first) * sign) / 2);
  return `M${write(point(first, aAcross))}C${write(point(first + pull, aAcross))} ${write(point(last - pull, bAcross))} ${write(point(last, bAcross))}`;
}

/** Words to place on a link: its route, and how large they are drawn. */
export interface LabelSize {
  route: readonly Point[];
  width: number;
  height: number;
}

/** A box by its top left corner and its size, as a layout returns its nodes. */
export interface DiagramBox extends Point {
  width: number;
  height: number;
}

/** How much two boxes share. */
const shared = (a: DiagramBox, b: DiagramBox) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

/**
 * The middle of each label: on the longest step of its route, or further along where it would lie on a node or on a
 * label before it, or else beside its line. Null for a route without a step.
 */
export function placeLabels(
  labels: readonly LabelSize[],
  nodes: readonly DiagramBox[] = [],
): (Point | null)[] {
  const taken = nodes.map((node) => ({ ...node }));
  // Each step as a thin box, to see which lines a label would hide.
  const lines = labels.flatMap(({ route }, own) =>
    route.slice(1).map((to, i) => {
      const from = route[i] as Point;
      return {
        own,
        x: Math.min(from.x, to.x),
        y: Math.min(from.y, to.y),
        width: Math.abs(to.x - from.x) + 1,
        height: Math.abs(to.y - from.y) + 1,
      };
    }),
  );
  return labels.map(({ route, width, height }, own) => {
    let best: Point | null = null;
    let least = Number.POSITIVE_INFINITY;
    const steps = route
      .slice(1)
      .map((to, i) => ({ from: route[i] as Point, to, long: distance(route[i] as Point, to) }))
      .filter((step) => step.long > 0)
      .sort((a, b) => b.long - a.long);
    steps.forEach(({ from, to, long }, nth) => {
      for (const part of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        for (const beside of [0, 1, -1]) {
          const x =
            from.x + (to.x - from.x) * part - (((to.y - from.y) / long) * beside * width) / 2;
          const y =
            from.y + (to.y - from.y) * part + (((to.x - from.x) / long) * beside * height) / 2;
          const box = { x: x - width / 2, y: y - height / 2, width, height };
          let cost = nth * 4 + Math.abs(part - 0.5) * 10 + (beside === 0 ? 0 : 40);
          // Once it is worse than another place, how much worse doesn't matter.
          for (let i = 0; i < taken.length && cost < least; i++) {
            cost += shared(box, taken[i] as DiagramBox) * 100;
          }
          for (let i = 0; i < lines.length && cost < least; i++) {
            const line = lines[i] as (typeof lines)[number];
            if (line.own !== own) cost += shared(box, line);
          }
          if (cost >= least) continue;
          least = cost;
          best = { x: round(x), y: round(y) };
        }
      }
    });
    const at = best as Point | null;
    if (at) taken.push({ x: at.x - width / 2, y: at.y - height / 2, width, height });
    return at;
  });
}

/** An id that is safe inside url(). React's own have colons or other signs in them. */
const headId = (id: string, kind: HeadKind) => `${id.replace(/[^\w-]/g, "")}-${kind}`;

/** The `markerEnd` or `markerStart` of a line that gets a head from `<ArrowHeads id={id}>`. */
export const headUrl = (id: string, kind: HeadKind) => `url(#${headId(id, kind)})`;

/** Each from the line's end, at 0 4, to the box, at x = 8. They begin a little inside the line, so no gap shows. */
const headShapes: Record<HeadKind, string> = {
  arrow: "M-0.5 1.25L7.25 4L-0.5 6.75Z",
  open: "M-0.5 4H7.25M3 0.5L7.25 4L3 7.5",
  one: "M-0.5 4H8M3.5 0.5V7.5",
  many: "M-0.5 4H8M0 4L8 0M0 4L8 8",
};

/**
 * A head's colour is that of its line. A browser that doesn't know context-stroke drops the style, and the class
 * underneath gives the colour links have by themselves.
 */
const lineColor = (solid: boolean): CSSProperties => ({
  stroke: "context-stroke",
  ...(solid ? { fill: "context-stroke" } : {}),
});

/** The heads of a diagram's links, once in the svg that draws them. Give it an id of `useId`. */
export function ArrowHeads({
  id,
  kinds = ["arrow"],
}: {
  id: string;
  kinds?: readonly HeadKind[] | undefined;
}) {
  return (
    <defs data-slot="arrow-heads">
      {[...new Set(kinds)].map((kind) => (
        <marker
          key={kind}
          data-slot="arrow-head"
          id={headId(id, kind)}
          viewBox="0 0 8 8"
          refX={0}
          refY={4}
          markerWidth={headLength}
          markerHeight={headLength}
          markerUnits="userSpaceOnUse"
          orient="auto-start-reverse"
          className="overflow-visible"
        >
          <path
            data-slot="arrow-head-shape"
            d={headShapes[kind]}
            strokeLinejoin="round"
            strokeLinecap="round"
            className={
              kind === "arrow"
                ? "fill-muted-foreground stroke-muted-foreground stroke-[1.5px]"
                : "fill-none stroke-muted-foreground stroke-[1.5px]"
            }
            style={lineColor(kind === "arrow")}
          />
        </marker>
      ))}
    </defs>
  );
}

export interface LinkLabelProps extends PartProps<"span"> {
  /** Its middle, in pixels from the top left corner of the diagram, which has to be positioned. */
  x: number;
  y: number;
}

/**
 * Words on a link, on a patch in the card's colour. HTML, so that they wrap and the browser's search finds them. Hidden
 * from screen readers, because a diagram says its links in words of its own: put nothing in it that takes focus.
 */
export const LinkLabel = forwardRef<HTMLSpanElement, LinkLabelProps>(function LinkLabel(
  { x, y, style, ...props },
  ref,
) {
  return usePart(
    "span",
    "link-label",
    "absolute w-max max-w-40 -translate-x-1/2 -translate-y-1/2 break-words rounded-sm bg-card px-1 text-center text-muted-foreground text-xs",
    { ...props, style: { left: x, top: y, ...style } },
    ref as ForwardedRef<HTMLElement>,
    { "aria-hidden": true },
  );
});
