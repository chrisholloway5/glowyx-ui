import { describe, expect, it } from "vitest";
import { toneFile } from "./tone-file.js";

const bytesOf = (address: string) =>
  Uint8Array.from(atob(address.split(",")[1] ?? ""), (letter) => letter.charCodeAt(0));
const textOf = (bytes: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...bytes.slice(from, to));

describe("toneFile", () => {
  it("is a wave file whose sizes agree with it", () => {
    const address = toneFile(880, 0.1);
    expect(address).toMatch(/^data:audio\/wav;base64,/);
    const bytes = bytesOf(address);
    const view = new DataView(bytes.buffer);
    expect(textOf(bytes, 0, 4)).toBe("RIFF");
    expect(textOf(bytes, 8, 16)).toBe("WAVEfmt ");
    expect(textOf(bytes, 36, 40)).toBe("data");
    expect(view.getUint32(4, true)).toBe(bytes.length - 8);
    expect(view.getUint32(24, true)).toBe(8000);
    expect(view.getUint32(40, true)).toBe(800);
    expect(bytes).toHaveLength(844);
  });

  it("begins and ends in silence, and sounds in between", () => {
    const samples = [...bytesOf(toneFile(880, 0.1)).slice(44)];
    expect(samples[0]).toBe(128);
    expect(Math.abs((samples.at(-1) ?? 0) - 128)).toBeLessThan(3);
    expect(Math.max(...samples)).toBeGreaterThan(220);
  });

  it("makes each only once", () => {
    expect(toneFile(440, 0.05)).toBe(toneFile(440, 0.05));
    expect(toneFile(440, 0.05)).not.toBe(toneFile(441, 0.05));
  });
});
