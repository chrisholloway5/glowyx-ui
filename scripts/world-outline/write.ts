/**
 * Writes the land into packages/ui/src/lib/world-outline.ts:
 * `node scripts/world-outline/write.ts <ne_50m_land.geojson>`. By hand, once: the land stays where it is. The shapes are
 * Natural Earth's at 1:50 million, which are in the public domain:
 * https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson
 *
 * They are simplified here, not taken at 1:110 million, because that set leaves out Singapore, Malta and Hawaii's
 * smaller islands. A second run over the same file writes the same text.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { GeoFeatures } from "../../packages/ui/src/lib/geo-projection.ts";
import { projection } from "../../packages/ui/src/lib/geo-projection.ts";

/** How far the coast may move, on a map 1,000 units wide where a degree at the equator is 2.8 of them. */
const TOLERANCE = 0.4;
/** Islands smaller than this are left out: some 22 km. */
const LEAST = 0.55;
/** Everything further south is Antarctica's. */
const SOUTH = -56;
/** The land is written in tenths of a degree. */
const UNIT = 10;

type Position = readonly [longitude: number, latitude: number];
type Flat = readonly [x: number, y: number, place: Position];

const [source] = process.argv.slice(2);
if (!source) throw new Error("Say where ne_50m_land.geojson is.");
const land = JSON.parse(readFileSync(source, "utf8")) as GeoFeatures;

/** Every ring without the point that closes it. A hole runs the other way round, so all can stand in one list. */
const rings = land.features
  .flatMap(({ geometry }): Position[][] => {
    const coordinates = geometry?.coordinates as unknown;
    return geometry?.type === "MultiPolygon"
      ? (coordinates as Position[][][]).flat()
      : (coordinates as Position[][]);
  })
  .map((ring) => ring.slice(0, -1))
  .filter((ring) => ring.every(([, latitude]) => latitude >= SOUTH));

/** A ring that ends at the date line, opened there: it begins and ends on the line. */
function openAt(ring: readonly Position[], side: 1 | -1): Position[] | undefined {
  const on = ring.map(([longitude]) => longitude * side > 179.99);
  const start = on.findIndex((yes, i) => yes && !on[(i + 1) % ring.length]);
  if (start < 0 || on.filter(Boolean).length < 2) return undefined;
  const turned = [...ring.slice(start), ...ring.slice(0, start)];
  const end = turned.findIndex(([longitude], i) => i > 0 && longitude * side > 179.99);
  return turned.slice(0, end + 1);
}

/** The data cuts land at the date line. A map with another middle would show that cut, so the halves are joined. */
function join180(all: readonly Position[][]): Position[][] {
  const result: Position[][] = [];
  const parts = all.flatMap((ring) => {
    const open = openAt(ring, -1);
    return open ? [open] : [];
  });
  for (const ring of all) {
    if (openAt(ring, -1)) continue;
    const open = openAt(ring, 1);
    if (!open) {
      result.push(ring);
      continue;
    }
    const near = (a: Position | undefined, b: Position | undefined) =>
      a !== undefined && b !== undefined && Math.abs(a[1] - b[1]) < 0.01;
    const at = parts.findIndex((part) => near(part[0], open.at(-1)) && near(part.at(-1), open[0]));
    const [other] = at < 0 ? [] : parts.splice(at, 1);
    if (!other) throw new Error(`Nothing meets the land at 180° and ${open[0]?.[1]}°.`);
    const moved = other.map(([longitude, latitude]): Position => [longitude + 360, latitude]);
    result.push([...open.slice(0, -1), ...moved.slice(0, -1)]);
  }
  if (parts.length > 0) throw new Error(`${parts.length} shapes at -180° have no other half.`);
  return result;
}

/** Douglas and Peucker's way to leave out what lies within `tolerance` of the line without it. */
function simplify(line: readonly Flat[], tolerance: number): Flat[] {
  const a = line[0] as Flat;
  const b = line[line.length - 1] as Flat;
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const long = dx * dx + dy * dy;
  let most = 0;
  let at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const [x, y] = line[i] as Flat;
    const along = long ? ((x - a[0]) * dx + (y - a[1]) * dy) / long : 0;
    const share = Math.min(1, Math.max(0, along));
    const off = Math.hypot(x - a[0] - share * dx, y - a[1] - share * dy);
    if (off > most) {
      most = off;
      at = i;
    }
  }
  if (most <= tolerance) return [a, b];
  return [
    ...simplify(line.slice(0, at + 1), tolerance).slice(0, -1),
    ...simplify(line.slice(at), tolerance),
  ];
}

/**
 * Rounding folds a narrow bay or a river's mouth into a line with nothing in it, which an outline would show. So a corner
 * where the coast turns back on itself, within some 10 degrees, is left out, and so is a point written twice.
 */
function withoutSpikes(ring: readonly number[][]): number[][] {
  const left = [...ring];
  for (let i = 0, calm = 0; left.length > 3 && calm < left.length; ) {
    const at = i % left.length;
    const [x = 0, y = 0] = left[at] as number[];
    const [ax = 0, ay = 0] = left[(at || left.length) - 1] as number[];
    const [bx = 0, by = 0] = left[(at + 1) % left.length] as number[];
    const [px, py, qx, qy] = [ax - x, ay - y, bx - x, by - y];
    const along = px * qx + py * qy;
    if (along >= 0 && Math.abs(px * qy - py * qx) <= along * 0.18) {
      left.splice(at, 1);
      i = Math.max(0, at - 1);
      calm = 0;
    } else {
      i = at + 1;
      calm++;
    }
  }
  return left;
}

const rounded = (line: readonly Flat[]) =>
  withoutSpikes(
    line.map(([, , [longitude, latitude]]) => [
      Math.round(longitude * UNIT),
      Math.round(latitude * UNIT),
    ]),
  );

/** Whether nothing lies inside a ring of whole numbers: no fill would paint it. */
function isFlat(ring: readonly number[][]): boolean {
  let area = 0;
  let [ax = 0, ay = 0] = ring.at(-1) ?? [];
  for (const [bx = 0, by = 0] of ring) {
    area += ax * by - bx * ay;
    [ax, ay] = [bx, by];
  }
  return area === 0;
}

/** Six bits to a character, the last of them saying that more follow; the sign is the lowest bit of the number. */
function write(value: number): string {
  let rest = value < 0 ? ~(value << 1) : value << 1;
  let text = "";
  while (rest >= 32) {
    text += String.fromCharCode((rest & 31) + 95);
    rest >>= 5;
  }
  return text + String.fromCharCode(rest + 63);
}

const view = projection("equal-earth", { center: 90 }).fit("world", { width: 1000 });
const middle = projection("equal-earth").fit("world", { width: 1000 });
const words: string[] = [];
let [x, y] = [0, 0];
let points = 0;
for (const ring of join180(rings)) {
  // Seen from 90° east the land from Portugal to Chukotka is in one piece, and from 0° America is.
  const from = ring.some(([longitude]) => longitude > 180) ? view : middle;
  const flat = ring.map((place): Flat => {
    const at = from.project({ longitude: place[0], latitude: place[1] });
    if (!at) throw new Error(`${place} is nowhere.`);
    return [at.x, at.y, place];
  });
  const xs = flat.map((point) => point[0]);
  const ys = flat.map((point) => point[1]);
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  if (size < LEAST) continue;
  // A small island keeps its shape: it may move by a fifth of its size.
  const tolerance = Math.min(TOLERANCE, size / 5);
  const start = flat[0] as Flat;
  const far = flat.reduce((best, point, i) => {
    const off = (p: Flat) => Math.hypot(p[0] - start[0], p[1] - start[1]);
    return off(point) > off(flat[best] as Flat) ? i : best;
  }, 0);
  const within = (most: number) =>
    rounded([
      ...simplify(flat.slice(0, far + 1), most).slice(0, -1),
      ...simplify([...flat.slice(far), start], most).slice(0, -1),
    ]);
  // Rounding may press the few corners of a small island into a line. A corner or two more mostly hold it open.
  let apart = within(tolerance);
  for (let part = 2; part <= 16 && isFlat(apart); part *= 2) apart = within(tolerance / part);
  if (isFlat(apart)) continue;
  let word = "";
  for (const [longitude = 0, latitude = 0] of apart) {
    word += write(longitude - x) + write(latitude - y);
    [x, y] = [longitude, latitude];
  }
  words.push(word);
  points += apart.length;
}

const file = join(import.meta.dirname, "..", "..", "packages/ui/src/lib/world-outline.ts");
const text = readFileSync(file, "utf8");
const written = text.replace(
  /const LAND = "[^"]*"/,
  () => `const LAND = ${JSON.stringify(words.join(" "))}`,
);
writeFileSync(file, written);
console.log(`${words.length} pieces of land with ${points} points`);
