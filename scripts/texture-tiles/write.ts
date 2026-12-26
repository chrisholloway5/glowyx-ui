/**
 * Writes the pictures into packages/ui/src/lib/texture-tiles.ts: `node scripts/texture-tiles/write.ts`.
 * By hand, once: a second run writes the same text, unless zlib has learnt to pack them better.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { crc32, deflateSync } from "node:zlib";
import { grainSize as SIZE } from "../../packages/ui/src/lib/texture-tiles.ts";

/** Numbers from 0 to 1, the same ones each time. */
function dice(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/**
 * The order in which the pixels of a square fill up when each next one goes where it is emptiest. That
 * is the "void and cluster" way to noise without clumps, by Robert Ulichney (1993). Distances go round
 * the edges, which closes the seam.
 */
function evenOrder(random: () => number): number[] {
  const near = Array.from({ length: SIZE }, (_, i) =>
    Math.exp(-(Math.min(i, SIZE - i) ** 2) / 4.5),
  );
  const crowd = new Float64Array(SIZE * SIZE);
  const full = new Uint8Array(SIZE * SIZE);
  const put = (at: number, sign: 1 | -1) => {
    full[at] = sign > 0 ? 1 : 0;
    for (let i = 0; i < crowd.length; i++) {
      const dx = Math.abs((i % SIZE) - (at % SIZE));
      const dy = Math.abs(Math.floor(i / SIZE) - Math.floor(at / SIZE));
      crowd[i] = (crowd[i] ?? 0) + sign * (near[dx] ?? 0) * (near[dy] ?? 0);
    }
  };
  /** The fullest place that is taken, or the emptiest one that is free. */
  const extreme = (taken: 0 | 1) => {
    let best = -1;
    for (let i = 0; i < crowd.length; i++) {
      if (full[i] !== taken) continue;
      const [a, b] = [crowd[i] ?? 0, crowd[best] ?? 0];
      if (best < 0 || (taken ? a > b : a < b)) best = i;
    }
    return best;
  };

  const first = new Set<number>();
  while (first.size < (SIZE * SIZE) / 10) first.add(Math.floor(random() * SIZE * SIZE));
  for (const at of first) put(at, 1);
  // Move the most crowded one to the emptiest place, until it comes back to where it was.
  for (;;) {
    const from = extreme(1);
    put(from, -1);
    const to = extreme(0);
    put(to, 1);
    if (to === from) break;
  }

  const order = new Array<number>(SIZE * SIZE).fill(0);
  const start = full.slice();
  for (let i = first.size - 1; i >= 0; i--) {
    const at = extreme(1);
    order[at] = i;
    put(at, -1);
  }
  start.forEach((taken, at) => {
    if (taken) put(at, 1);
  });
  for (let i = first.size; i < SIZE * SIZE; i++) {
    const at = extreme(0);
    order[at] = i;
    put(at, 1);
  }
  return order;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type), data]);
  const frame = Buffer.alloc(body.length + 8);
  frame.writeUInt32BE(data.length);
  body.copy(frame, 4);
  frame.writeUInt32BE(crc32(body), body.length + 4);
  return frame;
}

/** A PNG of four colours: black, black that shows a third, white that shows a third, white. */
function grain(): string {
  const random = dice(5);
  // Perfectly even noise looks like a halftone screen. Some disorder makes it grain again.
  const loose = evenOrder(random).map((place) => place + random() * SIZE * SIZE * 0.6);
  const level = new Array<number>(loose.length).fill(0);
  [...loose.keys()]
    .sort((a, b) => (loose[a] ?? 0) - (loose[b] ?? 0))
    .forEach((at, i) => {
      level[at] = Math.floor((i * 4) / loose.length);
    });

  const header = Buffer.from([0, 0, 0, SIZE, 0, 0, 0, SIZE, 2, 3, 0, 0, 0]);
  const rows = Buffer.alloc(SIZE * (SIZE / 4 + 1));
  level.forEach((value, at) => {
    const x = at % SIZE;
    const byte = Math.floor(at / SIZE) * (SIZE / 4 + 1) + 1 + (x >> 2);
    rows[byte] = (rows[byte] ?? 0) | (value << (6 - 2 * (x & 3)));
  });
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("PLTE", Buffer.from([0, 0, 0, 0, 0, 0, 255, 255, 255, 255, 255, 255])),
    chunk("tRNS", Buffer.from([255, 90, 90, 255])),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  return `url(data:image/png;base64,${png.toString("base64")})`;
}

const short = (value: number) => String(Number(value.toFixed(1)));

/** A path's text for each place where it shows: its own, and those a tile further when it crosses an edge. */
function around(size: number, x: number, y: number, reach: number, rest: string): string {
  const places = (at: number) =>
    [at, at - size, at + size].filter((p) => p > -reach && p < size + reach);
  return places(x)
    .flatMap((left) => places(y).map((top) => `M${short(left)} ${short(top)}${rest}`))
    .join("");
}

/** The shapes in black, and once more in white, turned by 180 degrees: so there is as much of both. */
function drawing(size: number, d: string, paint: "fill" | "stroke", rest = ""): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"${rest}><path id="a" d="${d}"/><use href="#a" ${paint}="#fff" transform="matrix(-1 0 0 -1 ${size} ${size})"/></svg>`;
  return `url(data:image/svg+xml,${encodeURIComponent(svg).replace(/[()']/g, (sign) => `%${sign.charCodeAt(0).toString(16)}`)})`;
}

function flecks(): string {
  const size = 113;
  const random = dice(23);
  let d = "";
  for (let i = 0; i < 22; i++) {
    const [x, y] = [random() * size, random() * size];
    // Many small ones and a few large.
    const wide = 0.7 + random() ** 3 * 1.8;
    const corners = Array.from({ length: 5 }, (_, k) => {
      const angle = ((k + random() * 0.8) / 5) * 2 * Math.PI;
      const far = wide * (0.7 + random() * 0.6);
      return [Math.cos(angle) * far, Math.sin(angle) * far] as const;
    });
    const steps = corners.slice(1).map(([cx, cy], k) => {
      const [px, py] = corners[k] ?? [0, 0];
      return `${short(cx - px)} ${short(cy - py)}`;
    });
    d += around(size, x, y, 6, `l${steps.join(" ")}z`);
  }
  return drawing(size, d, "fill");
}

function fibres(): string {
  const size = 181;
  const random = dice(11);
  let d = "";
  for (let i = 0; i < 13; i++) {
    let angle = random() * 2 * Math.PI;
    const long = 24 + random() * 44;
    let [x, y] = [0, 0];
    const curve = Array.from({ length: 3 }, () => {
      angle += (random() - 0.5) * 1.5;
      x += (Math.cos(angle) * long) / 3;
      y += (Math.sin(angle) * long) / 3;
      return `${short(x)} ${short(y)}`;
    });
    d += around(size, random() * size, random() * size, long, `c${curve.join(" ")}`);
  }
  return drawing(
    size,
    d,
    "stroke",
    ' fill="none" stroke="#000" stroke-width=".7" stroke-linecap="round"',
  );
}

const file = join(import.meta.dirname, "..", "..", "packages/ui/src/lib/texture-tiles.ts");
const tiles = { grainTile: grain(), fleckTile: flecks(), fibreTile: fibres() };
let text = readFileSync(file, "utf8");
for (const [name, tile] of Object.entries(tiles)) {
  text = text.replace(
    new RegExp(`(${name} =\\s*)"[^"]*"`),
    (_, before: string) => `${before}"${tile}"`,
  );
  console.log(`${name}: ${tile.length} characters`);
}
writeFileSync(file, text);
