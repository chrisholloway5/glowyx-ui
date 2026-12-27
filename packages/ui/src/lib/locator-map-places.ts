/**
 * Where the pins of a Locator Map stand, which of them join, and on which side their names go. Kept free
 * of "use client" so any module can import it.
 */
import type { Point } from "./chart-utils.js";
import { type GeoPlace, projection } from "./geo-projection.js";
import { outlinePath } from "./world-outline.js";

/** The edges of a map in degrees. One whose west is more than its east reaches over the date line. */
export type LocatorMapBounds = readonly [west: number, south: number, east: number, north: number];

/** A drawing of your own, such as a plan of a town: one path, for the `d` of an SVG path. */
export interface LocatorMapDrawing {
  path: string;
  /** What of the path's units there is to see. */
  viewBox: readonly [x: number, y: number, width: number, height: number];
  /** What the drawing's edges are, where it was drawn to scale. */
  bounds?: LocatorMapBounds | undefined;
  /** In place of `bounds`: where a place lies, in the path's units, or `null` for one that isn't on it. */
  project?: ((place: GeoPlace) => Point | null) | undefined;
}

/** A picture of a map, such as one of a town. */
export interface LocatorMapPicture {
  src: string;
  /** The same picture for dark mode. */
  darkSrc?: string | undefined;
  /** Its own size in px, which gives it its shape. */
  width: number;
  height: number;
  bounds: LocatorMapBounds;
}

/** What is under the pins: the outline of the world that comes with it, or a map of your own. */
export type LocatorMapSource = "world" | LocatorMapDrawing | LocatorMapPicture;

/** What shows of a map. The points are parts of its width and height, from 0 to 1. */
export interface LocatorMapFrame {
  /** For the `viewBox` of what draws it. */
  viewBox: readonly [x: number, y: number, width: number, height: number];
  /** The land, or "" for a picture. */
  path: string;
  /** One for each place: `null` for one that isn't on the map. */
  points: readonly (Point | null)[];
  /** How far in it is worth going: the world's coasts are too coarse for a town. */
  maxZoom: number;
}

export interface LocatorMapFrameOptions {
  /** `"fit"` closes in on the places, `"all"` shows the whole map. */
  view: "fit" | "all";
  /** Width by height. Without it a map of the reader's own keeps its shape. */
  ratio?: number | undefined;
  /** Between the outermost places and the edge, as a part of the width. Default 0.1. */
  room?: number | undefined;
}

const WIDTH = 1000;
/** How far in people can go, and for how much of that the coast is drawn. */
const MOST = 8;
/** From side to side, in degrees: the closest that the world's coasts look well, and the closest they are good for. */
const CLOSE = 16;
const CLOSEST = 6;
/** From this many degrees on, the usual map would blow up the north too much. */
const WIDE = 110;

const isIn = ({ x, y }: Point) => x >= 0 && x <= 1 && y >= 0 && y <= 1;
const isPlace = ({ latitude, longitude }: GeoPlace) =>
  Number.isFinite(longitude) && Math.abs(latitude) <= 90;

function worldFrame(
  places: readonly GeoPlace[],
  { view, ratio, room = 0.1 }: LocatorMapFrameOptions,
): LocatorMapFrame {
  const height = ratio && WIDTH / ratio;
  const shown = view === "fit" ? places.filter(isPlace) : [];
  const size = { width: WIDTH, height: height ?? WIDTH / 1.6, padding: WIDTH * room };
  const close = (what: readonly GeoPlace[]) => {
    const map = projection("mercator").fit(what, size);
    const at = (x: number) => map.invert({ x, y: map.height / 2 }) ?? { longitude: 0, latitude: 0 };
    const degrees = (at(WIDTH).longitude - at(0).longitude + 360) % 360 || 360;
    return { map, degrees, middle: at(WIDTH / 2) };
  };
  let near = shown.length > 0 ? close(shown) : undefined;
  if (near && near.degrees < CLOSE) {
    const { latitude, longitude } = near.middle;
    const half = CLOSE * (0.5 - room);
    near = close([
      ...shown,
      { latitude, longitude: longitude - half },
      { latitude, longitude: longitude + half },
    ]);
  }
  const map =
    near && near.degrees < WIDE
      ? near.map
      : shown.length > 0
        ? projection().fit(shown, size)
        : projection().fit("world", { width: WIDTH, height });
  const maxZoom = near?.map === map ? Math.min(MOST, near.degrees / CLOSEST) : MOST;
  return {
    viewBox: [0, 0, map.width, map.height],
    path: outlinePath(map, 0.5),
    points: places.map((place) => {
      const point = map.project(place);
      const part = point && { x: point.x / map.width, y: point.y / map.height };
      return part && isIn(part) ? part : null;
    }),
    maxZoom,
  };
}

/** How far north a latitude lies on the maps of the web, which pictures of towns are taken from. */
const north = (latitude: number) => Math.log(Math.tan((90 + latitude) * (Math.PI / 360)));

/** Where a place lies between the edges, as parts of the map's width and height. */
function between([west, south, east, top]: LocatorMapBounds, place: GeoPlace): Point {
  const wide = (east - west + 360) % 360 || 360;
  const over = (((place.longitude - west) % 360) + 360) % 360;
  // Just west of the map is a little less than nothing, and not nearly all the way round.
  const x = over > (wide + 360) / 2 ? over - 360 : over;
  return {
    x: x / wide,
    y: (north(top) - north(place.latitude)) / (north(top) - north(south)),
  };
}

function ownFrame(
  map: LocatorMapDrawing | LocatorMapPicture,
  places: readonly GeoPlace[],
  { view, ratio, room = 0.1 }: LocatorMapFrameOptions,
): LocatorMapFrame {
  const [left, top, width, height] =
    "path" in map ? map.viewBox : ([0, 0, map.width, map.height] as const);
  const { bounds } = map;
  const project = "project" in map ? map.project : undefined;
  const points = places.map((place) => {
    if (!isPlace(place)) return null;
    const at = project?.(place);
    const part = project
      ? at && { x: (at.x - left) / width, y: (at.y - top) / height }
      : bounds && between(bounds, place);
    return part && isIn(part) ? part : null;
  });

  const shown = view === "fit" ? points.filter((point) => point !== null) : [];
  const shape = ratio ?? width / height;
  const span = (values: number[], whole: number) => {
    const [least, most] = [Math.min(...values) * whole, Math.max(...values) * whole];
    return { middle: (least + most) / 2, length: most - least };
  };
  let [w, h] = [Math.max(width, height * shape), Math.max(height, width / shape)];
  let [x, y] = [(width - w) / 2, (height - h) / 2];
  if (shown.length > 0) {
    const across = span(
      shown.map((point) => point.x),
      width,
    );
    const down = span(
      shown.map((point) => point.y),
      height,
    );
    // Never closer than a third of the map: people have to see where in the town they are.
    const needed = Math.max(
      across.length / (1 - 2 * room),
      (down.length * shape) / (1 - 2 * room * shape),
      Math.min(width, height * shape) / 3,
    );
    if (needed < w) {
      [w, h] = [needed, needed / shape];
      const held = (middle: number, part: number, whole: number) =>
        part > whole ? (whole - part) / 2 : Math.min(whole - part, Math.max(0, middle - part / 2));
      [x, y] = [held(across.middle, w, width), held(down.middle, h, height)];
    }
  }
  return {
    viewBox: [left + x, top + y, w, h],
    path: "path" in map ? map.path : "",
    points: points.map(
      (point) => point && { x: (point.x * width - x) / w, y: (point.y * height - y) / h },
    ),
    maxZoom: MOST,
  };
}

/** What shows of the map, and where on it each place is. The same in every browser and on the server. */
export function frameOf(
  map: LocatorMapSource,
  places: readonly GeoPlace[],
  options: LocatorMapFrameOptions,
): LocatorMapFrame {
  return map === "world" ? worldFrame(places, options) : ownFrame(map, places, options);
}

/** Pins that stand as one. */
export interface PinGroup extends Point {
  /** Which places, by their number in the list, in its order. */
  members: number[];
}

/**
 * Joins what stands closer together than `least`, in px on a map of that size, until nothing does. A group stands in
 * the middle of its places, and comes in the order of its first one.
 */
export function joinPins(
  points: readonly (Point | null)[],
  size: { width: number; height: number },
  least: number,
): PinGroup[] {
  const groups = points.flatMap((point, index): PinGroup[] =>
    point ? [{ ...point, members: [index] }] : [],
  );
  // All before this one are far from every other.
  let at = 0;
  while (at < groups.length) {
    const { x, y } = groups[at] as PinGroup;
    const near = groups.findIndex(
      (other, index) =>
        index !== at && Math.hypot((other.x - x) * size.width, (other.y - y) * size.height) < least,
    );
    if (near < 0) {
      at++;
      continue;
    }
    const last = Math.max(at, near);
    at = Math.min(at, near);
    const [a, b] = [groups[at] as PinGroup, groups[last] as PinGroup];
    const members = [...a.members, ...b.members].sort((one, other) => one - other);
    const middle = (one: number, other: number) =>
      (one * a.members.length + other * b.members.length) / members.length;
    // It stands elsewhere now, so it is the next one to be looked at.
    groups[at] = { x: middle(a.x, b.x), y: middle(a.y, b.y), members };
    groups.splice(last, 1);
  }
  return groups.sort((a, b) => (a.members[0] as number) - (b.members[0] as number));
}

/** Where the name of a pin stands: beside it, to the right or the left, or only in its note. */
export type NameSide = "right" | "left" | "none";

export interface NamedPin extends Point {
  /** The width of its name in px, or 0 for a pin without one. */
  name: number;
  /** One whose tip is the place stands above it, and not around it. */
  isTall?: boolean | undefined;
}

/** Half of a pin and of a line of text, in px, the height of a tall one, and the room beside a name. */
const HALF = 12;
const TALL = 32;
const GAP = 4;

/**
 * The side of each name on a map of that size, in px. A name that would lie over another name or pin, or reach over the
 * map's edge, goes to the left of its pin, and if there is no room there either, it goes away.
 */
export function placeNames(
  pins: readonly NamedPin[],
  size: { width: number; height: number },
): NameSide[] {
  type Box = readonly [left: number, top: number, right: number, bottom: number];
  const at = pins.map(({ x, y }) => ({ x: x * size.width, y: y * size.height }));
  const taken = at.map(({ x, y }, index): Box => {
    const isTall = pins[index]?.isTall;
    return [x - HALF, y - (isTall ? TALL : HALF), x + HALF, isTall ? y : y + HALF];
  });
  return pins.map(({ name }, index) => {
    if (name <= 0) return "none";
    const { x, y } = at[index] as Point;
    for (const side of ["right", "left"] as const) {
      const start = side === "right" ? x + HALF : x - HALF - name;
      const box: Box = [start, y - HALF, start + name, y + HALF];
      const isFree =
        box[0] >= 0 &&
        box[2] <= size.width &&
        taken.every(
          (other, i) =>
            i === index ||
            box[0] >= other[2] + GAP ||
            box[2] + GAP <= other[0] ||
            box[1] >= other[3] ||
            box[3] <= other[1],
        );
      if (!isFree) continue;
      taken.push(box);
      return side;
    }
    return "none";
  });
}
