/**
 * Writes the land into packages/ui/src/lib/globe-land.ts: `node scripts/globe-land/write.ts <ne_50m_land.geojson>`. By
 * hand, once: the land stays where it is. The shapes are Natural Earth's at 1:50 million, which are in the public domain:
 * https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson
 *
 * A point is land when at least two fifths of the ground nearest to it are. A second run over the same file writes the
 * same text.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { GeoFeatures } from "../../packages/ui/src/lib/geo-projection.ts";
import { GLOBE_POINTS, globePoint } from "../../packages/ui/src/lib/globe-land.ts";

const SAMPLES = 60;
const LEAST = 0.4;

const [source] = process.argv.slice(2);
if (!source) throw new Error("Say where ne_50m_land.geojson is.");
const land = JSON.parse(readFileSync(source, "utf8")) as GeoFeatures;

type Position = readonly [longitude: number, latitude: number];
const rings = land.features
  .flatMap(({ geometry }): (readonly Position[])[] => {
    const coordinates = geometry?.coordinates as unknown;
    return geometry?.type === "MultiPolygon"
      ? (coordinates as Position[][][]).flat()
      : (coordinates as Position[][]);
  })
  .map((ring) => {
    const latitudes = ring.map(([, latitude]) => latitude);
    return { ring, south: Math.min(...latitudes), north: Math.max(...latitudes) };
  });

/** Whether an odd number of coasts lie to the west. A lake is a ring of its own, so it counts as water. */
function isLand(longitude: number, latitude: number): boolean {
  let inside = false;
  for (const { ring, south, north } of rings) {
    if (latitude < south || latitude > north) continue;
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1] as Position;
      const [x2, y2] = ring[i] as Position;
      if (y1 > latitude === y2 > latitude) continue;
      if (x1 + ((x2 - x1) * (latitude - y1)) / (y2 - y1) < longitude) inside = !inside;
    }
  }
  return inside;
}

const degrees = 180 / Math.PI;
/** The radius of a round patch as large as each point's share of the globe. */
const reach = (2 / Math.sqrt(GLOBE_POINTS)) * degrees;
const bytes = new Uint8Array(Math.ceil(GLOBE_POINTS / 8));
let dots = 0;
for (let i = 0; i < GLOBE_POINTS; i++) {
  const { x, y, z } = globePoint(i);
  const latitude = Math.asin(y) * degrees;
  const longitude = Math.atan2(x, z) * degrees;
  let hits = 0;
  for (let j = 0; j < SAMPLES; j++) {
    const far = reach * Math.sqrt((j + 0.5) / SAMPLES);
    const angle = j * 2.4;
    const north = Math.max(-89.99, Math.min(89.99, latitude + far * Math.sin(angle)));
    const east = longitude + (far * Math.cos(angle)) / Math.cos(north / degrees);
    if (isLand(((((east + 180) % 360) + 360) % 360) - 180, north)) hits++;
  }
  if (hits < LEAST * SAMPLES) continue;
  dots++;
  bytes[i >> 3] = (bytes[i >> 3] ?? 0) | (1 << (i & 7));
}

const file = join(import.meta.dirname, "..", "..", "packages/ui/src/lib/globe-land.ts");
const text = readFileSync(file, "utf8");
const written = Buffer.from(bytes).toString("base64");
writeFileSync(file, text.replace(/const LAND = "[^"]*"/, `const LAND = "${written}"`));
console.log(`${dots} dots of land in ${bytes.length} bytes`);
