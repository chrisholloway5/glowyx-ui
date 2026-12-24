/**
 * Writes the land into packages/ui/src/lib/land-dots.ts: `node scripts/land-dots/write.ts <ne_50m_land.geojson>`. By
 * hand, once: the land stays where it is. The shapes are Natural Earth's at 1:50 million, which are in the public domain:
 * https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson
 *
 * A cell is land when at least two fifths of it are. A second run over the same file writes the same text.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { GeoFeatures } from "../../packages/ui/src/lib/geo-projection.ts";
import { projection } from "../../packages/ui/src/lib/geo-projection.ts";

/** Cells along the equator. It gives some 6,500 dots of land. */
const COLUMNS = 222;
const SAMPLES = 7;
const LEAST = 0.4;
const ROW = Math.sqrt(3) / 2;

const [source] = process.argv.slice(2);
if (!source) throw new Error("Say where ne_50m_land.geojson is.");
const land = JSON.parse(readFileSync(source, "utf8")) as GeoFeatures;

type Ring = readonly (readonly [number, number])[];
const rings = land.features.flatMap(({ geometry }): Ring[] => {
  const coordinates = geometry?.coordinates as unknown;
  return geometry?.type === "MultiPolygon"
    ? (coordinates as Ring[][]).flat()
    : (coordinates as Ring[]);
});

/** Where the coast crosses a parallel, from west to east: land lies between the first and the second, and so on. */
function crossings(latitude: number): number[] {
  const found: number[] = [];
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1] as readonly [number, number];
      const [x2, y2] = ring[i] as readonly [number, number];
      if (y1 > latitude !== y2 > latitude) {
        found.push(x1 + ((x2 - x1) * (latitude - y1)) / (y2 - y1));
      }
    }
  }
  return found.sort((a, b) => a - b);
}

const grid = projection("equal-earth", { center: 0 }).fit("world", { width: COLUMNS });
const middle = grid.project({ longitude: 0, latitude: 0 }) as { x: number; y: number };
const north = Math.floor(middle.y / ROW);
const south = Math.floor((grid.height - middle.y) / ROW);
const bytes = new Uint8Array(Math.ceil(((north + south + 1) * (COLUMNS + 1)) / 8));
let dots = 0;
for (let row = -north; row <= south; row++) {
  const hits = new Array<number>(COLUMNS + 1).fill(0);
  for (let i = 0; i < SAMPLES; i++) {
    const y = middle.y + (row + (i + 0.5) / SAMPLES - 0.5) * ROW;
    const latitude = grid.invert({ x: middle.x, y })?.latitude;
    if (latitude === undefined) continue;
    const coast = crossings(latitude);
    for (let cell = 0; cell <= COLUMNS; cell++) {
      for (let j = 0; j < SAMPLES; j++) {
        const x = middle.x + cell - COLUMNS / 2 + (row & 1) / 2 + (j + 0.5) / SAMPLES - 0.5;
        const place = grid.invert({ x, y });
        if (place && coast.filter((lon) => lon < place.longitude).length % 2 === 1) {
          hits[cell] = (hits[cell] ?? 0) + 1;
        }
      }
    }
  }
  hits.forEach((count, cell) => {
    if (count < LEAST * SAMPLES ** 2) return;
    dots++;
    const index = (row + north) * (COLUMNS + 1) + cell;
    bytes[index >> 3] = (bytes[index >> 3] ?? 0) | (1 << (index & 7));
  });
}

const file = join(import.meta.dirname, "..", "..", "packages/ui/src/lib/land-dots.ts");
const text = readFileSync(file, "utf8");
const written = text
  .replace(/columns: \d+/, `columns: ${COLUMNS}`)
  .replace(/north: \d+/, `north: ${north}`)
  .replace(/bits: "[^"]*"/, `bits: "${Buffer.from(bytes).toString("base64")}"`);
writeFileSync(file, written);
console.log(`${dots} dots of land in ${bytes.length} bytes`);
