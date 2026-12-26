import { readFileSync } from "node:fs";

/** The width and height of a picture, read from the file itself, so that the page keeps its place. */
export function pictureSize(path: string): { width: number; height: number } {
  const file = readFileSync(path);
  const size = (width: number, height: number) => ({ width, height });
  if (path.endsWith(".svg")) {
    const [, width, height] =
      /viewBox="[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)"/.exec(file.toString("utf8")) ??
      [];
    if (width && height) return size(Number(width), Number(height));
  }
  if (path.endsWith(".png")) return size(file.readUInt32BE(16), file.readUInt32BE(20));
  if (path.endsWith(".gif")) return size(file.readUInt16LE(6), file.readUInt16LE(8));
  if (path.endsWith(".webp")) {
    const kind = file.toString("latin1", 12, 16);
    if (kind === "VP8X") return size(file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1);
    if (kind === "VP8 ")
      return size(file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff);
    if (kind === "VP8L") {
      const bits = file.readUInt32LE(21);
      return size((bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1);
    }
  }
  if (/\.jpe?g$/.test(path)) {
    for (let at = 2; at < file.length - 9; ) {
      const marker = file.readUInt8(at + 1);
      const holdsSize = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
      if (holdsSize) return size(file.readUInt16BE(at + 7), file.readUInt16BE(at + 5));
      at += 2 + file.readUInt16BE(at + 2);
    }
  }
  if (path.endsWith(".avif")) {
    // The box "ispe" holds the size, after four bytes of version and flags.
    const at = file.indexOf("ispe");
    if (at > 0) return size(file.readUInt32BE(at + 8), file.readUInt32BE(at + 12));
  }
  throw new Error(`${path}: no size can be read from this picture`);
}
