/**
 * A point on a ball of radius 1 round the middle, as a screen counts: `x` to the right, `y` down, `z`
 * towards the reader. Draw it at the ball's middle plus `x` and `y` times its radius; it is on the near
 * side where `z` is above 0.
 */
export interface Point3 {
  x: number;
  y: number;
  z: number;
}

export interface SphereRotation {
  /** Degrees to the right, round the axis through the poles. `-longitude` brings a place to the middle. */
  turn?: number | undefined;
  /** Degrees by which the top then leans to the reader. `latitude` brings a place to the middle. */
  tip?: number | undefined;
}

export interface GreatArcOptions {
  /** How far the middle stands off the ball, as a share of its radius. Default `0.2`. */
  lift?: number | undefined;
  /** How many straight pieces it has. Default `32`. */
  steps?: number | undefined;
}

const radians = Math.PI / 180;

/**
 * A place on the globe, in degrees: north and east are positive. Latitude 0, longitude 0 is in front.
 * Longitudes go round, so 190 is 170 west. Latitudes stop at the poles.
 */
export function toPoint(latitude: number, longitude: number): Point3 {
  const up = Math.min(90, Math.max(-90, latitude)) * radians;
  const east = longitude * radians;
  return { x: Math.cos(up) * Math.sin(east), y: -Math.sin(up), z: Math.cos(up) * Math.cos(east) };
}

/** Where a point is once the ball has been turned and then tipped. */
export function rotatePoint(
  { x, y, z }: Point3,
  { turn = 0, tip = 0 }: SphereRotation = {},
): Point3 {
  const sinTurn = Math.sin(turn * radians);
  const cosTurn = Math.cos(turn * radians);
  const sinTip = Math.sin(tip * radians);
  const cosTip = Math.cos(tip * radians);
  const near = z * cosTurn - x * sinTurn;
  return {
    x: x * cosTurn + z * sinTurn,
    y: y * cosTip + near * sinTip,
    z: near * cosTip - y * sinTip,
  };
}

/** So many points, evenly spread from top to bottom without a crowd at the poles. One alone is in front. */
export function evenPoints(count: number): Point3[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const all = Math.max(0, Math.floor(count) || 0);
  return Array.from({ length: all }, (_, i) => {
    const y = (2 * i + 1) / all - 1;
    const ring = Math.sqrt(1 - y * y);
    return { x: ring * Math.sin(i * golden), y, z: ring * Math.cos(i * golden) };
  });
}

/**
 * The shortest way over the ball from one point to another, both ends included, raised in the middle.
 * Between opposite points, which have no shortest way, it goes over the north. The same point twice
 * gives that one point.
 */
export function greatArc(
  from: Point3,
  to: Point3,
  { lift = 0.2, steps = 32 }: GreatArcOptions = {},
): Point3[] {
  const along = from.x * to.x + from.y * to.y + from.z * to.z;
  /** What is left of a point without its share in the direction of `from`: the way one sets out. */
  const aside = (point: Point3, share: number) => {
    const x = point.x - from.x * share;
    const y = point.y - from.y * share;
    const z = point.z - from.z * share;
    return { x, y, z, length: Math.hypot(x, y, z) };
  };
  let way = aside(to, along);
  const angle = Math.atan2(way.length, along);
  if (angle < 1e-6) return [{ ...from }];
  // Opposite places are a rounding error off a line, which would send the arc anywhere.
  if (way.length < 1e-6) way = aside({ x: 0, y: -1, z: 0 }, -from.y);
  // From a pole, the north is no way to go: over the front then.
  if (way.length < 1e-6) way = aside({ x: 0, y: 0, z: 1 }, from.z);

  const pieces = Math.max(1, Math.round(steps) || 1);
  return Array.from({ length: pieces + 1 }, (_, i) => {
    const done = i / pieces;
    const height = 1 + lift * Math.sin(Math.PI * done);
    const ahead = Math.cos(angle * done) * height;
    const side = (Math.sin(angle * done) * height) / way.length;
    return {
      x: from.x * ahead + way.x * side,
      y: from.y * ahead + way.y * side,
      z: from.z * ahead + way.z * side,
    };
  });
}
