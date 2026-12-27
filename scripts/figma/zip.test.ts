import { inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { zip } from "./zip.ts";

/** Reads a ZIP as a program does that unpacks it: from the list at its end. */
function unzip(bytes: Buffer): Record<string, string> {
  const end = bytes.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  const files: Record<string, string> = {};
  let at = bytes.readUInt32LE(end + 16);
  for (let count = bytes.readUInt16LE(end + 10); count > 0; count--) {
    expect(bytes.readUInt32LE(at)).toBe(0x02014b50);
    const [packed, named] = [bytes.readUInt32LE(at + 20), bytes.readUInt16LE(at + 28)];
    const file = bytes.readUInt32LE(at + 42);
    expect(bytes.readUInt32LE(file)).toBe(0x04034b50);
    const from = file + 30 + bytes.readUInt16LE(file + 26);
    const name = bytes.toString("utf8", at + 46, at + 46 + named);
    files[name] = inflateRawSync(bytes.subarray(from, from + packed)).toString("utf8");
    at += 46 + named;
  }
  return files;
}

describe("the plugin as one file", () => {
  it("unpacks to what was put in", () => {
    const words = "A kit of many layers. ".repeat(500);
    const made = zip({ "kit/ui.html": Buffer.from(words), "kit/größe.txt": Buffer.from("ä") });
    expect(made.length).toBeLessThan(1000);
    expect(unzip(made)).toEqual({ "kit/ui.html": words, "kit/größe.txt": "ä" });
  });

  it("is the same every time", () => {
    const files = { "a.txt": Buffer.from("a") };
    expect(zip(files).equals(zip(files))).toBe(true);
  });
});
