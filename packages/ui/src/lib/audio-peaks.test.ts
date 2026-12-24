import { afterEach, describe, expect, it, vi } from "vitest";
import { audioPeaks, resamplePeaks } from "./audio-peaks.js";

/** As much of an AudioBuffer as is asked for. */
function sound(...channels: number[][]): AudioBuffer {
  return {
    length: channels[0]?.length ?? 0,
    numberOfChannels: channels.length,
    getChannelData: (i: number) => Float32Array.from(channels[i] ?? []),
  } as unknown as AudioBuffer;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("audioPeaks", () => {
  it("scales the loudest slice to 1", async () => {
    const samples = [0, 0, 0.25, -0.25, 0.5, -0.5, 0.1, -0.1];
    expect(await audioPeaks(sound(samples), 4)).toEqual([0, 0.5, 1, 0.2]);
  });

  it("leaves silence at 0, hiss too", async () => {
    expect(await audioPeaks(sound(Array(100).fill(0)), 3)).toEqual([0, 0, 0]);
    expect(await audioPeaks(sound(Array(100).fill(0.0001)), 3)).toEqual([0, 0, 0]);
  });

  it("hears a sound on one side only", async () => {
    expect(await audioPeaks(sound([0, 0], [0, 0.5]), 2)).toEqual([0, 1]);
  });

  it("gives as many steps as asked for, also from very little", async () => {
    expect(await audioPeaks(sound([0.1, 0.2]), 4)).toEqual([0.5, 0.5, 1, 1]);
    expect(await audioPeaks(sound([]), 2)).toEqual([0, 0]);
    expect(await audioPeaks(sound([1]), 0)).toEqual([]);
    expect(await audioPeaks(sound(Array(1000).fill(1)))).toHaveLength(200);
  });

  it("pauses in a long sound", async () => {
    const pause = vi.spyOn(MessagePort.prototype, "postMessage");
    const long = Array(2 ** 20 + 1).fill(0.5);
    expect(await audioPeaks(sound(long), 1)).toEqual([1]);
    expect(pause).toHaveBeenCalled();
    pause.mockRestore();
  });

  it("decodes a copy, at another rate where the low one is refused", async () => {
    const rates: number[] = [];
    vi.stubGlobal(
      "OfflineAudioContext",
      class {
        constructor(_channels: number, _length: number, rate: number) {
          rates.push(rate);
          if (rate < 44_100) throw new DOMException("No such rate", "NotSupportedError");
        }
        async decodeAudioData(data: ArrayBuffer) {
          expect(data).not.toBe(file);
          return sound([...new Uint8Array(data)]);
        }
      },
    );
    const file = Uint8Array.of(0, 2, 4, 4).buffer;
    expect(await audioPeaks(file, 4)).toEqual([0, 0.5, 1, 1]);
    expect(rates).toEqual([16_000, 44_100]);
  });
});

describe("resamplePeaks", () => {
  it("keeps the loudest of each group when it shrinks", () => {
    const peaks = Array.from({ length: 200 }, (_, i) => (i % 40 === 17 ? 1 : 0.2));
    const fewer = resamplePeaks(peaks, 50);
    expect(fewer).toHaveLength(50);
    expect(fewer.filter((peak) => peak === 1)).toHaveLength(5);
    expect(resamplePeaks([0.1, 0.9, 0.2, 0.3, 0.8], 2)).toEqual([0.9, 0.8]);
  });

  it("takes a list of any length", () => {
    expect(resamplePeaks(Array(300_000).fill(0.5), 1)).toEqual([0.5]);
  });

  it("repeats when it grows", () => {
    expect(resamplePeaks([0.2, 1], 4)).toEqual([0.2, 0.2, 1, 1]);
  });

  it("leaves an empty list empty, and gives no steps when none are asked for", () => {
    expect(resamplePeaks([], 5)).toEqual([]);
    expect(resamplePeaks([1], 0)).toEqual([]);
  });
});
