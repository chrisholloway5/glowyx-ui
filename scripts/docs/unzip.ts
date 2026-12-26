/** For tests: the files of a zip archive, read from the list at its end as every program does. */
import { inflateRawSync } from "node:zlib";

/** By their names in it. Throws when the list and the files don't agree. */
export function unzip(bytes: Buffer): Map<string, Buffer> {
  const end = bytes.lastIndexOf("PK\x05\x06");
  const files = new Map<string, Buffer>();
  let at = bytes.readUInt32LE(end + 16);
  for (let left = bytes.readUInt16LE(end + 10); left > 0; left -= 1) {
    if (bytes.toString("latin1", at, at + 4) !== "PK\x01\x02") throw new Error(`No file at ${at}`);
    const packed = bytes.readUInt32LE(at + 20);
    const length = bytes.readUInt16LE(at + 28);
    const start = bytes.readUInt32LE(at + 42);
    const name = bytes.toString("utf8", at + 46, at + 46 + length);
    const own = bytes.toString("utf8", start + 30, start + 30 + length);
    if (own !== name) throw new Error(`${name} is ${own} in its place`);
    files.set(
      name,
      inflateRawSync(bytes.subarray(start + 30 + length, start + 30 + length + packed)),
    );
    at += 46 + length;
  }
  if (at !== end) throw new Error("The list is longer than it says");
  return files;
}
