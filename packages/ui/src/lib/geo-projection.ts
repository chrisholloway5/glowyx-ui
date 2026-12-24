import type { Point } from "./chart-utils.js";

/**
 * How the round world is laid flat. "equal-earth" and "conic" keep the sizes of areas true, which shading by a number
 * needs; "conic" suits one country or continent well north or south of the equator. "mercator" keeps shapes and blows
 * up the north. "plane" is for drawings that aren't of the world, such as a floor plan: x to the right and y down.
 */
export type GeoProjectionName = "equal-earth" | "mercator" | "equirectangular" | "conic" | "plane";

/** A place by name, so that nobody can swap the two numbers. On a "plane" they are x and y. */
export interface GeoPlace {
  longitude: number;
  latitude: number;
}

/**
 * An area by its edges in degrees. One whose west is more than its east reaches over the date line. "world" is all the
 * land that people live on: from 56° south to 84° north, so without Antarctica.
 */
export type GeoArea = "world" | readonly [west: number, south: number, east: number, north: number];

/** Numbers in lists in lists, as deep as the geometry's type asks for. */
export type GeoCoordinates = readonly (number | GeoCoordinates)[];

/** A shape as GeoJSON writes it. `type` is any text, because TypeScript reads it so from an imported JSON file. */
export interface GeoGeometry {
  type: string;
  coordinates?: GeoCoordinates | undefined;
  /** The shapes of a GeometryCollection. */
  geometries?: readonly GeoGeometry[] | undefined;
}

export interface GeoFeature {
  type?: string | undefined;
  id?: string | number | undefined;
  properties?: object | null | undefined;
  geometry: GeoGeometry | null;
}

/** A GeoJSON FeatureCollection. */
export interface GeoFeatures {
  type?: string | undefined;
  features: readonly GeoFeature[];
}

export interface GeoSize {
  width: number;
  /** Without it, the map is as high as what it shows. With it, the map stands in the middle of the box. */
  height?: number | undefined;
  /** Room on every side, inside `width` and `height`. Default 0. */
  padding?: number | undefined;
}

/** A map of a certain size: what turns places into points, and what `geoPath` draws on. */
export interface GeoView {
  name: GeoProjectionName;
  /** The longitude in the middle. The map ends 180° to each side of it. */
  center: number;
  width: number;
  height: number;
  /** Where a place lies, also when that is outside the box. `null` for one that can't be: NaN, or a latitude past 90. */
  project(place: GeoPlace): Point | null;
  /** The place at a point, or `null` beside the map. */
  invert(point: Point): GeoPlace | null;
  /**
   * From where to where to draw a line between two places so that it goes the short way round. That is one pair of
   * points, or two when the way leads over the map's edge: it leaves at one side and comes in at the other, at the same
   * latitude. Empty when a place can't be.
   */
  link(from: GeoPlace, to: GeoPlace): (readonly [from: Point, to: Point])[];
}

export interface GeoProjection {
  /**
   * A map that shows all of `what`: shapes, places or an area. A few places close together get 5° of land around them.
   * With nothing to show it is a map of the world.
   */
  fit(what: GeoFeatures | readonly GeoPlace[] | GeoArea, size: GeoSize): GeoView;
}

export interface GeoProjectionOptions {
  /** The longitude in the middle. By default the middle of what is shown, the short way round, and 0 for the world. */
  center?: number | undefined;
}

/** A place in degrees, longitude first. In what is cut, the longitude counts from the middle of the map. */
type Position = readonly [number, number];

interface Shape {
  kind: "point" | "line" | "area";
  points: readonly Position[];
  /** The polygon it belongs to: its holes have the same number. */
  part: number;
  hole: boolean;
}

/** A projection in units of the globe's radius, y down, from degrees and back. `from` may leave the world. */
interface Flat {
  to(lon: number, lat: number): Position;
  from(x: number, y: number): Position;
}

const RAD = Math.PI / 180;
/** Where Mercator's square map ends. */
const MERCATOR_END = 85.0511287798066;
const WORLD = [-180, -56, 180, 84] as const;

const held = (n: number, end: number) => Math.min(end, Math.max(-end, n));

/** The latitude of a sine. At a pole float noise may take it past 1. */
const latitudeOf = (sine: number) =>
  Math.asin(Math.abs(sine) <= 1 + 1e-9 ? held(sine, 1) : Number.NaN) / RAD;

/** A longitude within 180° of the middle. Both edges stay what they are, with some room for float noise. */
function wrap(lon: number): number {
  return Math.abs(lon) <= 180 + 1e-9 ? lon : lon - 360 * Math.round(lon / 360);
}

/* Equal Earth, by Šavrič, Patterson and Jenny (2018). */
const ROOT = Math.sqrt(3) / 2;
const rise = (t: number) => {
  const t2 = t * t;
  return t * (1.340264 - 0.081106 * t2 + t2 ** 3 * (0.000893 + 0.003796 * t2));
};
const slope = (t: number) => {
  const t2 = t * t;
  return 1.340264 - 0.243318 * t2 + t2 ** 3 * (0.006251 + 0.034164 * t2);
};

function flatten(name: GeoProjectionName, south: number, north: number): Flat {
  if (name === "plane") return { to: (x, y) => [x, y], from: (x, y) => [x, y] };
  if (name === "equal-earth") {
    return {
      to(lon, lat) {
        const t = Math.asin(ROOT * Math.sin(lat * RAD));
        return [(lon * RAD * Math.cos(t)) / (ROOT * slope(t)), -rise(t)];
      },
      from(x, y) {
        let t = -y / 1.340264;
        // Newton's method: four rounds are exact on the map, and beside it the answer only has to be off the map.
        for (let i = 0; i < 6; i++) t = held(t - (rise(t) + y) / slope(t), 1.2);
        return [(x * ROOT * slope(t)) / Math.cos(t) / RAD, latitudeOf(Math.sin(t) / ROOT)];
      },
    };
  }
  if (name === "mercator") {
    return {
      to: (lon, lat) => [
        lon * RAD,
        -Math.log(Math.tan((90 + held(lat, MERCATOR_END)) * (RAD / 2))),
      ],
      from: (x, y) => [x / RAD, (2 * Math.atan(Math.exp(-y))) / RAD - 90],
    };
  }
  const middle = (south + north) / 2;
  if (name === "equirectangular") {
    // Distances are right in the middle of the map, so a country isn't drawn too wide. For the world this is 1.
    const squeeze = Math.max(0.01, Math.cos(middle * RAD));
    return {
      to: (lon, lat) => [lon * RAD * squeeze, -lat * RAD],
      from: (x, y) => [x / RAD / squeeze, -y / RAD],
    };
  }
  // Albers' cone, which cuts the globe a sixth of the way in from the south and from the north.
  const inset = (north - south) / 6;
  const a = Math.sin((south + inset) * RAD);
  const b = Math.sin((north - inset) * RAD);
  // A cone around the equator would be a cylinder: this one is so long that nobody sees the difference.
  const n = (a + b < 0 ? -1 : 1) * Math.max(0.01, Math.abs(a + b) / 2);
  const c = Math.max(1 + a * b, 2 * Math.abs(n));
  return {
    to(lon, lat) {
      const far = Math.sqrt(Math.max(0, c - 2 * n * Math.sin(lat * RAD))) / n;
      return [far * Math.sin(n * lon * RAD), far * Math.cos(n * lon * RAD)];
    },
    from(x, y) {
      const side = Math.sign(n);
      const lon = Math.atan2(side * x, side * y) / n / RAD;
      return [lon, latitudeOf((c - (x * x + y * y) * n * n) / (2 * n))];
    },
  };
}

function viewOf(
  name: GeoProjectionName,
  center: number,
  flat: Flat,
  scale: number,
  [left, top]: Position,
  width: number,
  height: number,
): GeoView {
  const plane = name === "plane";
  const end = name === "mercator" ? MERCATOR_END : 90;
  const put = (lon: number, lat: number): Point => {
    const [x, y] = flat.to(lon, lat);
    return { x: x * scale + left, y: y * scale + top };
  };
  const project = ({ longitude, latitude }: GeoPlace): Point | null => {
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
    if (plane) return put(longitude, latitude);
    return Math.abs(latitude) > 90 ? null : put(wrap(longitude - center), latitude);
  };
  return {
    name,
    center,
    width,
    height,
    project,
    invert({ x, y }) {
      const [lon, lat] = flat.from((x - left) / scale, (y - top) / scale);
      if (plane) return { longitude: lon, latitude: lat };
      // Written so that NaN is outside too.
      if (!(Math.abs(lon) <= 180 + 1e-9 && Math.abs(lat) <= end + 1e-9)) return null;
      return { longitude: wrap(lon + center), latitude: held(lat, end) };
    },
    link(from, to) {
      const a = project(from);
      const b = project(to);
      if (!a || !b) return [];
      const start = wrap(from.longitude - center);
      const way = wrap(to.longitude - center) - start;
      if (plane || Math.abs(way) <= 180) return [[a, b]];
      const edge = -180 * Math.sign(way);
      const share = (edge - start) / (way + 2 * edge || 1);
      const latitude = from.latitude + (to.latitude - from.latitude) * share;
      return [
        [a, put(edge, latitude)],
        [put(-edge, latitude), b],
      ];
    },
  };
}

/** How many lists each type wraps around a position. */
const depths: Readonly<Record<string, number>> = {
  Point: 0,
  MultiPoint: 1,
  LineString: 1,
  MultiLineString: 2,
  Polygon: 2,
  MultiPolygon: 3,
};

function shapesOf(geometry: GeoGeometry | null | undefined, shapes: Shape[] = []): Shape[] {
  for (const inner of geometry?.geometries ?? []) shapesOf(inner, shapes);
  const depth = depths[geometry?.type ?? ""];
  if (depth === undefined || !geometry?.coordinates) return shapes;
  let nested: unknown = geometry.coordinates;
  for (let i = depth; i < 3; i++) nested = [nested];
  const kind = geometry.type.endsWith("Polygon")
    ? "area"
    : geometry.type.endsWith("Point")
      ? "point"
      : "line";
  for (const polygon of nested as Position[][][]) {
    const part = shapes.length;
    polygon?.forEach((points, ring) => {
      if (points) shapes.push({ kind, points, part, hole: kind === "area" && ring > 0 });
    });
  }
  return shapes;
}

const isPosition = (p: Position | null | undefined): p is Position =>
  !!p && Number.isFinite(p[0]) && Number.isFinite(p[1]);

/** Longitudes counted from `center` without a jump at the date line, and without the positions that are none. */
function unroll({ kind, points }: Shape, center: number): Position[] {
  const valid = points.filter(isPosition);
  const first = valid[0];
  if (!first) return [];
  const last = valid[valid.length - 1] as Position;
  if (kind === "area" && (last[0] !== first[0] || last[1] !== first[1])) valid.push(first);
  let before = center;
  let turn = 0;
  const line = valid.map(([lon, lat]): Position => {
    const step = lon - before;
    // An edge takes the short way round. Only one of 360° sharp means it: data cut at the date line runs like that
    // along the South Pole.
    if (Math.abs(step) > 180 && Math.abs(step) !== 360) turn -= 360 * Math.round(step / 360);
    before = lon;
    return [lon - center + turn, held(lat, 90)];
  });
  const start = (line[0] as Position)[0];
  const end = (line[line.length - 1] as Position)[0];
  if (kind === "area" && Math.abs(end - start) > 180) {
    // Once around the globe: a pole lies inside.
    const pole = line.reduce((sum, [, lat]) => sum + lat, 0) < 0 ? -90 : 90;
    line.push([end, pole], [start, pole]);
  }
  return line;
}

const crossing = (a: Position, b: Position, lon: number): Position => [
  lon,
  a[1] + ((b[1] - a[1]) * (lon - a[0])) / (b[0] - a[0]),
];

/** The part of a ring on one side of a meridian, closed again: its new edge has to bend with the map like any other. */
function clipRing(ring: readonly Position[], edge: number, side: 1 | -1): Position[] {
  const kept: Position[] = [];
  let a = ring[ring.length - 1];
  for (const b of ring) {
    const inside = (b[0] - edge) * side >= 0;
    if (a && inside !== (a[0] - edge) * side >= 0) kept.push(crossing(a, b, edge));
    if (inside) kept.push(b);
    a = b;
  }
  if (kept[0]) kept.push(kept[0]);
  return kept;
}

/** The parts of a line between the map's two edges. */
function clipLine(line: readonly Position[]): Position[][] {
  const parts: Position[][] = [];
  let part: Position[] | undefined;
  let a = line[0] as Position;
  for (const b of line.slice(1)) {
    const from = held(a[0], 180);
    const to = held(b[0], 180);
    if (from === to && (from !== a[0] || to !== b[0])) {
      part = undefined;
    } else {
      if (!part) {
        part = [from === a[0] ? a : crossing(a, b, from)];
        parts.push(part);
      }
      part.push(to === b[0] ? b : crossing(a, b, to));
      if (to !== b[0]) part = undefined;
    }
    a = b;
  }
  return parts;
}

/** A shape as it lies on the map, in two or more pieces if it reaches over the map's edge. */
function piecesOf(shape: Shape, name: GeoProjectionName, center: number): Position[][] {
  if (name === "plane") return [shape.points.filter(isPosition)];
  if (shape.kind === "point") {
    return shape.points
      .filter(isPosition)
      .map(([lon, lat]) => [[wrap(lon - center), held(lat, 90)]]);
  }
  const line = unroll(shape, center);
  let west = Number.POSITIVE_INFINITY;
  let east = Number.NEGATIVE_INFINITY;
  for (const [lon] of line) {
    west = Math.min(west, lon);
    east = Math.max(east, lon);
  }
  if (west >= -180 && east <= 180) return [line];
  const pieces: Position[][] = [];
  const first = Math.ceil((-180 - east) / 360 + 1e-9);
  const last = Math.floor((180 - west) / 360 - 1e-9);
  for (let turn = first; turn <= last; turn++) {
    const moved = line.map(([lon, lat]): Position => [lon + 360 * turn, lat]);
    if (shape.kind === "area") pieces.push(clipRing(clipRing(moved, -180, 1), 180, -1));
    else pieces.push(...clipLine(moved));
  }
  return pieces;
}

/**
 * A piece's points on the map. An edge is straight in degrees, as GeoJSON has it, so on a map that bends it gets more
 * points, until it is within `detail` of where it belongs.
 */
function trace(piece: readonly Position[], view: GeoView, detail: number): Point[] {
  const straight = view.name === "plane" || view.name === "equirectangular";
  const at = ([lon, latitude]: Position) =>
    view.project({ longitude: lon + view.center, latitude }) as Point;
  const points: Point[] = [];
  const bend = (a: Position, b: Position, from: Point, to: Point, depth: number) => {
    const half: Position = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const point = at(half);
    const off = Math.hypot(point.x - (from.x + to.x) / 2, point.y - (from.y + to.y) / 2);
    // A long edge may cross its chord right in the middle.
    const long = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) > 30;
    if (depth > 9 || !(off > detail || long)) return;
    bend(a, half, from, point, depth + 1);
    points.push(point);
    bend(half, b, point, to, depth + 1);
  };
  let a: Position | undefined;
  let from: Point | undefined;
  for (const b of piece) {
    const to = at(b);
    if (a && from && !straight) bend(a, b, from, to, 0);
    points.push(to);
    a = b;
    from = to;
  }
  return points;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** What holds all the points, and the box so far. */
function boxOf(points: readonly Point[], so?: Box): Box {
  let { left, right, top, bottom } = so ?? {
    left: Number.POSITIVE_INFINITY,
    right: Number.NEGATIVE_INFINITY,
    top: Number.POSITIVE_INFINITY,
    bottom: Number.NEGATIVE_INFINITY,
  };
  for (const { x, y } of points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return { left, right, top, bottom };
}

/** The middle of the shortest stretch that holds all these longitudes, or 0 when they go around the world. */
function middleOf(stretches: readonly Position[]): number {
  const sorted = stretches
    .map(([west, east]): Position => {
      const turn = 360 * Math.floor((west + 180) / 360);
      return [west - turn, east - turn];
    })
    .sort((a, b) => a[0] - b[0]);
  const first = (sorted[0] as Position)[0];
  let end = first;
  let gap = 0;
  let start = first;
  for (const [west, east] of [...sorted, [first + 360, first + 360] as const]) {
    if (west - end > gap) {
      gap = west - end;
      start = west;
    }
    end = Math.max(end, east);
  }
  return gap < 60 ? 0 : wrap(start + (360 - gap) / 2);
}

type Edges = Exclude<GeoArea, string>;

/** Points along the edges of an area, close enough to follow their bends. */
function edgePoints(west: number, wide: number, south: number, north: number): Position[] {
  const points: Position[] = [];
  // The world is widest at the equator, which may lie between two steps.
  const lats = south < 0 && north > 0 ? [0] : [];
  for (let i = 0; i <= 32; i++) {
    const lon = west + (wide * i) / 32;
    points.push([lon, south], [lon, north]);
    lats.push(south + ((north - south) * i) / 32);
  }
  for (const lat of lats) points.push([west, lat], [west + wide, lat]);
  return points;
}

const pointShape = (points: readonly Position[]): Shape => ({
  kind: "point",
  points,
  part: 0,
  hole: false,
});

type Shown = GeoFeatures | readonly GeoPlace[] | GeoArea;

function fitted(
  name: GeoProjectionName,
  options: GeoProjectionOptions,
  what: Shown,
  size: GeoSize,
): GeoView {
  const plane = name === "plane";
  const wanted = options.center;
  const shapes: Shape[] = [];
  let middle: number | undefined;
  let few = false;
  if (typeof what === "string" || typeof what[0 as never] === "number") {
    const edges = typeof what === "string" ? WORLD : (what as Edges);
    const across = edges[2] - edges[0];
    const wide = plane || across === 360 ? across : ((across % 360) + 360) % 360 || 360;
    middle = edges[0] + wide / 2;
    // All the way round, the edges are the map's own.
    const west = wide === 360 && Number.isFinite(wanted) ? (wanted as number) - 180 : edges[0];
    shapes.push(pointShape(edgePoints(west, wide, edges[1], edges[3])));
  } else if ("features" in what) {
    for (const feature of what.features) shapesOf(feature?.geometry, shapes);
  } else {
    few = !plane;
    const places = (what as readonly GeoPlace[]).map((p): Position => [p?.longitude, p?.latitude]);
    shapes.push(pointShape(places.filter(([, lat]) => plane || Math.abs(lat) <= 90)));
  }

  const stretches: Position[] = [];
  let south = Number.POSITIVE_INFINITY;
  let north = Number.NEGATIVE_INFINITY;
  let most = 0;
  for (const shape of shapes) {
    for (const piece of shape.kind === "point" || plane
      ? piecesOf(shape, name, 0)
      : [unroll(shape, 0)]) {
      let west = Number.POSITIVE_INFINITY;
      let east = Number.NEGATIVE_INFINITY;
      for (const [lon, lat] of piece) {
        west = Math.min(west, lon);
        east = Math.max(east, lon);
        south = Math.min(south, lat);
        north = Math.max(north, lat);
      }
      if (west > east) continue;
      stretches.push([west, east]);
      most = Math.max(most, east - west);
    }
  }
  if (stretches.length === 0) return fitted(name, options, plane ? [0, 0, 1, 1] : "world", size);
  const center = plane
    ? 0
    : wrap(Number.isFinite(wanted) ? (wanted as number) : (middle ?? middleOf(stretches)));
  if (few) {
    const lat = (south + north) / 2;
    const lon = middleOf(stretches);
    shapes.push(
      pointShape([
        [lon - 2.5, lat - 2.5],
        [lon + 2.5, lat + 2.5],
      ]),
    );
  }

  const flat = flatten(name, south, north);
  const unit = viewOf(name, center, flat, 1, [0, 0], 0, 0);
  let box: Box | undefined;
  // A twenty-thousandth of what is shown.
  const detail = Math.max(most, north - south) * RAD * 5e-5;
  for (const shape of shapes) {
    for (const piece of piecesOf(shape, name, center)) box = boxOf(trace(piece, unit, detail), box);
  }
  const { left, right, top, bottom } = box as Box;

  const width = size.width > 0 && Number.isFinite(size.width) ? size.width : 1;
  const given = size.height !== undefined && size.height > 0 && Number.isFinite(size.height);
  const least = given ? Math.min(width, size.height as number) : width;
  const padding = Math.min(Math.max(0, size.padding || 0), least * 0.45);
  // A single line or point has no width or height of its own.
  const across = Math.max(right - left, (bottom - top) / 100) || RAD;
  const down = Math.max(bottom - top, across / 100);
  let scale = (width - 2 * padding) / across;
  if (given) scale = Math.min(scale, ((size.height as number) - 2 * padding) / down);
  const height = given ? (size.height as number) : down * scale + 2 * padding;
  const corner: Position = [
    width / 2 - ((left + right) / 2) * scale,
    height / 2 - ((top + bottom) / 2) * scale,
  ];
  return viewOf(name, center, flat, scale, corner, width, height);
}

/**
 * Turns longitude and latitude into points on a flat map, in two steps: which projection, and what the map shows at
 * which size. `projection().fit(countries, { width: 800 })` is a view that `geoPath` draws on and that places marks:
 * `view.project({ longitude: 13.4, latitude: 52.5 })`. The same input gives the same view everywhere.
 */
export function projection(
  name: GeoProjectionName = "equal-earth",
  options: GeoProjectionOptions = {},
): GeoProjection {
  return { fit: (what, size) => fitted(name, options, what, size) };
}

/** Without the points closer than `detail` to the one before. */
function thin(points: readonly Point[], detail: number): Point[] {
  let last: Point | undefined;
  return points.filter((point) => {
    if (last && Math.hypot(point.x - last.x, point.y - last.y) < detail) return false;
    last = point;
    return true;
  });
}

/**
 * The path of a shape on a map, for a `path` with `fillRule="evenodd"`: holes stay open whichever way round they are
 * written. What lies over the map's edge comes in at the other side. Points closer than `detail` to the last one are
 * dropped, in units of the view (default 0.3): on a map that zooms to eight times its size, pass 0.3 / 8. An area too
 * small to see is a dot as large as a pixel there, never nothing. "" means there is no shape: `null`, an empty one, or
 * points alone.
 */
export function geoPath(
  geometry: GeoGeometry | null | undefined,
  view: GeoView,
  detail = 0.3,
): string {
  const least = detail > 0 && detail < 1e9 ? detail : 0;
  const digits = least > 0 ? Math.min(3, Math.max(0, Math.ceil(-Math.log10(least)))) : 3;
  const factor = 10 ** digits;
  const write = (n: number) => Math.round(n * factor) / factor;
  const pixel = Math.min(1, (least || 0.3) / 0.3);
  const paths: string[] = [];
  let largest = -1;
  let dot = "";
  let dotAt = 0;
  for (const shape of shapesOf(geometry)) {
    if (shape.kind === "point") continue;
    const area = shape.kind === "area";
    for (const piece of piecesOf(shape, view.name, view.center)) {
      const all = trace(piece, view, least || 0.3);
      const { left, right, top, bottom } = boxOf(all);
      const across = Math.max(right - left, bottom - top);
      if (!shape.hole && across > largest) {
        largest = across;
        dotAt = paths.length;
        const [x, y] = [(left + right - pixel) / 2, (top + bottom - pixel) / 2].map(write);
        dot = `M${x} ${y}h${write(pixel)}v${write(pixel)}h${-write(pixel)}Z`;
      }
      const points = thin(all, least);
      const [first, ...rest] = points.map(({ x, y }) => `${write(x)} ${write(y)}`);
      const drawn = points.length >= (area ? 3 : 2);
      paths.push(drawn ? `M${first}L${rest.join(" ")}${area ? "Z" : ""}` : "");
    }
  }
  if (largest >= 0 && largest < pixel) paths[dotAt] = dot;
  return paths.join("");
}

/** Where to write an area's name, and how much room its largest part has. */
export interface GeoCenter extends Point {
  /** The size of the whole part, from edge to edge. */
  width: number;
  height: number;
  /** How wide the part is at this very point: a longer name reaches over the border. */
  room: number;
}

/** Twice the area, and the middle weighted by it. */
function weigh(points: readonly Point[]): { area: number; x: number; y: number } {
  let area = 0;
  let x = 0;
  let y = 0;
  const origin = points[0] as Point;
  let a = points[points.length - 1] as Point;
  for (const b of points) {
    // Counted from the first point, so that a tiny area far from 0 keeps its digits.
    const cross = (a.x - origin.x) * (b.y - origin.y) - (b.x - origin.x) * (a.y - origin.y);
    area += cross;
    x += (a.x + b.x - 2 * origin.x) * cross;
    y += (a.y + b.y - 2 * origin.y) * cross;
    a = b;
  }
  if (area === 0) return { area, x: origin.x, y: origin.y };
  return { area: Math.abs(area), x: origin.x + x / (3 * area), y: origin.y + y / (3 * area) };
}

/**
 * A point inside the largest part of an area, for its name or its mark, with the room for a name and that part's size
 * on the map: an area of a few pixels needs a ring to be found. `null` for a shape without areas.
 */
export function geoCenter(
  geometry: GeoGeometry | null | undefined,
  view: GeoView,
): GeoCenter | null {
  const parts: { shape: Shape; points: Point[] }[] = [];
  for (const shape of shapesOf(geometry)) {
    if (shape.kind !== "area") continue;
    for (const piece of piecesOf(shape, view.name, view.center)) {
      if (piece.length > 0) parts.push({ shape, points: trace(piece, view, 0.3) });
    }
  }
  let largest: (typeof parts)[number] | undefined;
  let middle = { area: -1, x: 0, y: 0 };
  for (const part of parts) {
    if (part.shape.hole) continue;
    const weight = weigh(part.points);
    if (weight.area > middle.area) {
      middle = weight;
      largest = part;
    }
  }
  if (!largest) return null;
  const { left, right, top, bottom } = boxOf(largest.points);
  // A crescent's middle lies outside it, and a hole's inside it. So look along the line through the middle.
  const crossings: number[] = [];
  for (const { shape, points } of parts) {
    if (points !== largest.points) {
      if (!shape.hole || shape.part !== largest.shape.part) continue;
      // Of a hole that the map's edge cuts, only the piece on this side.
      const hole = boxOf(points);
      if (hole.left < left - 1 || hole.right > right + 1) continue;
    }
    let a = points[points.length - 1] as Point;
    for (const b of points) {
      if (a.y > middle.y !== b.y > middle.y) {
        crossings.push(a.x + ((b.x - a.x) * (middle.y - a.y)) / (b.y - a.y));
      }
      a = b;
    }
  }
  crossings.sort((a, b) => a - b);
  let x = middle.x;
  let room = 0;
  for (let i = 0; i + 1 < crossings.length; i += 2) {
    const from = crossings[i] as number;
    const to = crossings[i + 1] as number;
    const holds = from < middle.x && middle.x < to;
    if (holds || to - from > room) {
      room = to - from;
      x = holds ? middle.x : (from + to) / 2;
    }
    if (holds) break;
  }
  return { x, y: middle.y, width: right - left, height: bottom - top, room };
}
