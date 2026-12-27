/** Packs a few files into a ZIP, for whoever gets the plugin from the page of a release. */
import { crc32, deflateRawSync } from "node:zlib";

/** The first moment that a ZIP can name, 1 January 1980. The same files give the same ZIP every time. */
const DATE = (1 << 5) | 1;
const DEFLATED = 8;
const VERSION = 20;

const numbers = (...parts: readonly (readonly [size: 2 | 4, value: number])[]): Buffer =>
  Buffer.concat(
    parts.map(([size, value]) => {
      const bytes = Buffer.alloc(size);
      if (size === 2) bytes.writeUInt16LE(value);
      else bytes.writeUInt32LE(value);
      return bytes;
    }),
  );

/** One file as it stands in a ZIP, and the entry for the list at its end. */
function packed(name: string, content: Buffer, at: number): { file: Buffer; entry: Buffer } {
  const data = deflateRawSync(content, { level: 9 });
  const title = Buffer.from(name, "utf8");
  // What a file and its entry both say: how it is packed, when, its sum, its sizes and its name's.
  const about = numbers(
    ...([
      [2, VERSION],
      [2, 0],
      [2, DEFLATED],
      [2, 0],
      [2, DATE],
      [4, crc32(content)],
      [4, data.length],
      [4, content.length],
      [2, title.length],
      [2, 0],
    ] as const),
  );
  const rest = numbers([2, 0], [2, 0], [2, 0], [4, 0], [4, at]);
  return {
    file: Buffer.concat([numbers([4, 0x04034b50]), about, title, data]),
    entry: Buffer.concat([numbers([4, 0x02014b50], [2, VERSION]), about, rest, title]),
  };
}

/** The files as one ZIP, by their paths in it. */
export function zip(files: Readonly<Record<string, Buffer>>): Buffer {
  const entries: Buffer[] = [];
  const parts: Buffer[] = [];
  let at = 0;
  for (const [name, content] of Object.entries(files)) {
    const { file, entry } = packed(name, content, at);
    parts.push(file);
    entries.push(entry);
    at += file.length;
  }
  const list = Buffer.concat(entries);
  const count = entries.length;
  const end = numbers([4, 0x06054b50], [2, 0], [2, 0], [2, count], [2, count]);
  return Buffer.concat([...parts, list, end, numbers([4, list.length], [4, at], [2, 0])]);
}
