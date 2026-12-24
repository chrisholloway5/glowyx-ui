/** Writes a zip archive, which every computer opens without a program of its own. */
import { crc32, deflateRawSync } from "node:zlib";

/** The first day that a zip file can name. The same files make the same archive, whenever it is made. */
const DAY = (1 << 5) | 1;
/** Bit 11: names are UTF-8. */
const UTF8 = 1 << 11;
const DEFLATED = 8;
const VERSION = 20;

export interface Packed {
  name: Buffer;
  data: Buffer;
  crc: number;
  size: number;
}

/** One file, made small. The same one can go into several archives. */
export function pack(name: string, content: string | Uint8Array): Packed {
  const bytes = Buffer.from(content as Uint8Array);
  return {
    name: Buffer.from(name),
    data: deflateRawSync(bytes, { level: 9 }),
    crc: crc32(bytes),
    size: bytes.length,
  };
}

/** What stands both before a file and in the list at the end. */
function facts({ name, data, crc, size }: Packed): Buffer {
  const head = Buffer.alloc(26);
  head.writeUInt16LE(VERSION, 0);
  head.writeUInt16LE(UTF8, 2);
  head.writeUInt16LE(DEFLATED, 4);
  head.writeUInt16LE(0, 6);
  head.writeUInt16LE(DAY, 8);
  head.writeUInt32LE(crc, 10);
  head.writeUInt32LE(data.length, 14);
  head.writeUInt32LE(size, 18);
  head.writeUInt16LE(name.length, 22);
  return head;
}

export function zip(files: readonly Packed[]): Buffer {
  if (files.length > 0xffff) throw new Error("A zip file of this form holds 65,535 files at most");
  const parts: Buffer[] = [];
  const list: Buffer[] = [];
  let at = 0;
  for (const file of files) {
    const head = facts(file);
    const entry = Buffer.alloc(14);
    entry.writeUInt32LE(at, 10);
    list.push(Buffer.from("PK\x01\x02"), Buffer.from([VERSION, 0]), head, entry, file.name);
    for (const part of [Buffer.from("PK\x03\x04"), head, file.name, file.data]) {
      parts.push(part);
      at += part.length;
    }
  }
  const directory = Buffer.concat(list);
  const end = Buffer.alloc(18);
  end.writeUInt16LE(files.length, 4);
  end.writeUInt16LE(files.length, 6);
  end.writeUInt32LE(directory.length, 8);
  end.writeUInt32LE(at, 12);
  return Buffer.concat([...parts, directory, Buffer.from("PK\x05\x06"), end]);
}
