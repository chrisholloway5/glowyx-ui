import { brotliDecompressSync } from "node:zlib";

const CMAP = 0;
const GLYF = 10;
const LOCA = 11;
const OTHER = 63;

/** The table that says which sign is which drawing. All tables of a woff2 file are packed as one. */
function cmapOf(file: Buffer): Buffer {
  if (file.toString("latin1", 0, 4) !== "wOF2") throw new Error("Not a woff2 file");
  const tables = file.readUInt16BE(12);
  const packed = file.readUInt32BE(20);
  let at = 48;
  /** A number of up to five bytes, seven bits in each. */
  const length = () => {
    let value = 0;
    for (;;) {
      const byte = file.readUInt8(at++);
      value = value * 128 + (byte & 0x7f);
      if (byte < 0x80) return value;
    }
  };
  let offset = 0;
  let place: [number, number] | undefined;
  for (let i = 0; i < tables; i++) {
    const flags = file.readUInt8(at++);
    const tag = flags & 0x3f;
    if (tag === OTHER) at += 4;
    const original = length();
    const version = flags >> 6;
    const changed = tag === GLYF || tag === LOCA ? version === 0 : version !== 0;
    const size = changed ? length() : original;
    if (tag === CMAP) place = [offset, size];
    offset += size;
  }
  if (!place) throw new Error("A font without a cmap table");
  const all = brotliDecompressSync(file.subarray(at, at + packed));
  return all.subarray(place[0], place[0] + place[1]);
}

/** Format 4: signs up to U+FFFF, in segments. */
function* inSegments(table: Buffer): Generator<number> {
  const count = table.readUInt16BE(6) / 2;
  const ends = 14;
  const starts = ends + count * 2 + 2;
  const deltas = starts + count * 2;
  const offsets = deltas + count * 2;
  for (let i = 0; i < count; i++) {
    const end = table.readUInt16BE(ends + i * 2);
    const start = table.readUInt16BE(starts + i * 2);
    const delta = table.readUInt16BE(deltas + i * 2);
    const offset = table.readUInt16BE(offsets + i * 2);
    for (let point = start; point <= end && point < 0xffff; point++) {
      const drawn = offset
        ? table.readUInt16BE(offsets + i * 2 + offset + (point - start) * 2)
        : (point + delta) & 0xffff;
      if (drawn !== 0) yield point;
    }
  }
}

/** Format 12: any sign, in groups. */
function* inGroups(table: Buffer): Generator<number> {
  const count = table.readUInt32BE(12);
  for (let i = 0; i < count; i++) {
    const at = 16 + i * 12;
    const start = table.readUInt32BE(at);
    const end = table.readUInt32BE(at + 4);
    const drawn = table.readUInt32BE(at + 8);
    for (let point = start; point <= end; point++) if (drawn + point - start !== 0) yield point;
  }
}

/** Every code point that a woff2 file has a drawing for. */
export function pointsIn(file: Buffer): Set<number> {
  const cmap = cmapOf(file);
  const points = new Set<number>();
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const table = cmap.subarray(cmap.readUInt32BE(4 + i * 8 + 4));
    const format = table.readUInt16BE(0);
    const read = format === 4 ? inSegments : format === 12 ? inGroups : undefined;
    for (const point of read?.(table) ?? []) points.add(point);
  }
  return points;
}
