import type { Point } from "./chart-utils.js";
import type { GeoPlace, GeoView } from "./geo-projection.js";

/** Golden angle: points in one and the same place leave it in directions of their own. */
const TURN = 2.4;
/** More points than these aren't moved. A map of so many is a cloud, and each pass looks at every pair. */
const MOST_MOVED = 400;

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Points closer to each other than `least` a little further apart, so that each can be seen and pointed at. The same
 * points always end in the same places. `null` for a place that can't be, and for one outside of the view.
 */
export function spreadPlaces(
  places: readonly GeoPlace[],
  view: Pick<GeoView, "project" | "width" | "height">,
  least: number,
): (Point | null)[] {
  const points = places.map((place) => {
    const point = view.project(place);
    if (!point) return null;
    const { x, y } = point;
    return x < 0 || x > view.width || y < 0 || y > view.height ? null : { x, y };
  });
  const drawn = points.filter((point) => point !== null);
  if (drawn.length <= MOST_MOVED) {
    for (let pass = 0; pass < 20; pass++) {
      let moved = false;
      for (let i = 0; i < drawn.length; i++) {
        for (let j = i + 1; j < drawn.length; j++) {
          const [a, b] = [drawn[i] as Point, drawn[j] as Point];
          const far = Math.hypot(b.x - a.x, b.y - a.y);
          // Not to the last bit, or it would never be done.
          if (far > least * 0.98) continue;
          const angle = far < least / 1000 ? j * TURN : Math.atan2(b.y - a.y, b.x - a.x);
          const step = (least - far) / 2;
          a.x -= Math.cos(angle) * step;
          a.y -= Math.sin(angle) * step;
          b.x += Math.cos(angle) * step;
          b.y += Math.sin(angle) * step;
          moved = true;
        }
      }
      if (!moved) break;
    }
  }
  return points.map(
    (point) =>
      point && {
        x: round(Math.min(view.width, Math.max(0, point.x))),
        y: round(Math.min(view.height, Math.max(0, point.y))),
      },
  );
}

export interface MapArc {
  /** The curve, for a `path` without a fill. */
  d: string;
  /** The ends of the whole curve, for a gradient along it. Of an arc over the map's edge one of them is outside. */
  from: Point;
  to: Point;
}

/** The control point of the curve from `a` to `b`: above the line between them, and no higher than the map. */
function above(a: Point, b: Point, view: Pick<GeoView, "width">): Point {
  const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  let [x, y] = [(b.y - a.y) / far, (a.x - b.x) / far];
  // One straight up or down has no side above it, and bends to where the map has room.
  const turned = Math.abs(y) < 0.3 ? x * (view.width / 2 - middle.x) < 0 : y > 0;
  if (turned) [x, y] = [-x, -y];
  let height = far * 0.45;
  // The curve gets half as far as its control point.
  while (height > 1 && middle.y + (y * height) / 2 < 4) height *= 0.8;
  return { x: middle.x + x * height, y: middle.y + y * height };
}

const between = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
/** Browsers differ in the last digits of a sine, and what the server wrote has to be what they work out. */
const tidy = ({ x, y }: Point): Point => ({ x: round(x), y: round(y) });
const curve = (a: Point, c: Point, b: Point) =>
  `M${round(a.x)} ${round(a.y)}Q${round(c.x)} ${round(c.y)} ${round(b.x)} ${round(b.y)}`;

/**
 * The curve from one place to another, the short way round the world. One that goes over the map's edge is two curves:
 * it leaves there and comes in at the other side. `ends` are the points to begin and end at, where they were moved.
 */
export function mapArcs(
  view: Pick<GeoView, "link" | "width">,
  from: GeoPlace,
  to: GeoPlace,
  ends: { from?: Point | null | undefined; to?: Point | null | undefined } = {},
): MapArc[] {
  const [first, second] = view.link(from, to);
  if (!first) return [];
  const a = ends.from ?? first[0];
  const b = ends.to ?? (second ?? first)[1];
  if (!second) {
    if (Math.hypot(a.x - b.x, a.y - b.y) < 1) return [];
    return [{ d: curve(a, above(a, b, view), b), from: tidy(a), to: tidy(b) }];
  }
  // As if the map went on: the end lies past the edge, by what is between the two sides of it.
  const edge = first[1].x;
  const across = edge - second[0].x;
  const past = { x: b.x + across, y: b.y };
  const c = above(a, past, view);
  const at = (t: number) => between(between(a, c, t), between(c, past, t), t);
  let [low, high] = [0, 1];
  for (let i = 0; i < 30; i++) {
    const t = (low + high) / 2;
    if (at(t).x < edge === a.x < edge) low = t;
    else high = t;
  }
  const cut = at(low);
  const back = ({ x, y }: Point): Point => ({ x: x - across, y });
  return [
    { d: curve(a, between(a, c, low), cut), from: tidy(a), to: tidy(past) },
    { d: curve(back(cut), back(between(c, past, low)), b), from: tidy(back(a)), to: tidy(b) },
  ];
}
