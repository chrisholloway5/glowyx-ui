import { describe, expect, it } from "vitest";
import {
  type LayerText,
  layerSpans,
  type PyramidOptions,
  pyramidLayout,
  roundedPath,
} from "./pyramid-layers.js";

/** The area of a layer of a pyramid that is as wide as it is high. */
const areaOf = ({ top, bottom }: { top: number; bottom: number }) => (bottom ** 2 - top ** 2) / 2;
const texts = (...titles: string[]): LayerText[] =>
  titles.map((title) => ({ title, detail: undefined }));
const layout = (list: LayerText[], more: Partial<PyramidOptions> = {}) =>
  pyramidLayout(list, {
    size: "md",
    down: false,
    gap: 4,
    inside: true,
    pressed: false,
    ...more,
  });

describe("layerSpans", () => {
  it("gives layers one height, with gaps between them, and fills the pyramid", () => {
    expect(layerSpans(3, { height: 100, gap: 5 })).toEqual([
      { top: 0, bottom: 30 },
      { top: 35, bottom: 65 },
      { top: 70, bottom: 100 },
    ]);
  });

  it("makes areas true shares, whatever the gaps take", () => {
    const spans = layerSpans(3, { height: 300, gap: 6, sizes: [10, 30, 60] });
    const [a = 0, b = 0, c = 0] = spans.map(areaOf);
    expect(b / a).toBeCloseTo(3, 3);
    expect(c / a).toBeCloseTo(6, 3);
    expect(spans.at(-1)?.bottom).toBeCloseTo(300, 3);
  });

  it("keeps a line for zero", () => {
    const [, zero] = layerSpans(3, { height: 200, gap: 4, sizes: [1, 0, 3] });
    expect((zero?.bottom ?? 0) - (zero?.top ?? 0)).toBeCloseTo(2);
  });

  it("falls back to one height where all are zero, and has one layer fill it all", () => {
    const [a, b] = layerSpans(2, { height: 100, gap: 0, sizes: [0, 0] });
    expect([a?.bottom, b?.bottom]).toEqual([50, 100]);
    expect(layerSpans(1, { height: 100, gap: 4 })).toEqual([{ top: 0, bottom: 100 }]);
  });
});

describe("roundedPath", () => {
  it("cuts each corner by its radius, and never by more than half a side", () => {
    const square = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    expect(roundedPath(square, 2)).toMatch(/^M0 2Q0 0 2 0L8 0Q10 0 10 2L/);
    expect(roundedPath(square, 50)).toMatch(/^M0 5Q0 0 5 0L/);
  });
});

describe("pyramidLayout", () => {
  it("has names on the layers that are wide enough, and the tip's beside it", () => {
    const { layers } = layout(texts("End to end", "Integration", "Unit"));
    expect(layers.map(({ inside }) => inside !== null)).toEqual([false, true, true]);
    expect(layers[0]?.leader).not.toBe("");
    expect(layers[2]?.leader).toBe("");
  });

  it("puts the tip below when it points down", () => {
    const { layers } = layout(texts("Awareness", "Interest", "Fit"), { down: true });
    expect(layers.map(({ inside }) => inside !== null)).toEqual([true, true, false]);
    expect(layers[0]?.width).toBeGreaterThan(layers[2]?.width ?? 0);
    expect(layers[0]?.y).toBeLessThan(layers[2]?.y ?? 0);
  });

  it("moves names beside it apart, in their order and inside the pyramid's height", () => {
    const { layers, height } = layout(texts("A", "B", "C", "D"), {
      inside: false,
      sizes: [1, 0, 1, 200],
    });
    const at = layers.map(({ textY }) => textY);
    for (let i = 1; i < at.length; i++) {
      expect((at[i] ?? 0) - (at[i - 1] ?? 0)).toBeGreaterThanOrEqual(23.9);
    }
    expect(at[0]).toBeGreaterThanOrEqual(12);
    expect(at.at(-1)).toBeLessThanOrEqual(height - 12);
  });

  it("keeps the numbers of thin layers off the thick one that they stand beside", () => {
    const { layers, width, height } = layout(texts("A", "B", "C"), { sizes: [0, 1, 900] });
    expect(layers.map(({ roomy }) => roomy)).toEqual([false, false, true]);
    const second = layers[1];
    expect(second?.numberX).toBeGreaterThan(((second?.numberY ?? 0) * width) / height / 2);
    expect(layers[2]?.numberX).toBe(0);
  });

  it("grows for long texts, and says when they still don't fit", () => {
    const long = (count: number) =>
      Array.from({ length: count }, (_, i) => ({
        title: `Layer ${i}`,
        detail: "A sentence that takes three lines beside a pyramid of this size, or four.",
      }));
    const some = layout(long(4), { inside: false });
    expect(some.height).toBeGreaterThan(216);
    expect(some.fits).toBe(true);
    expect(layout(long(12), { inside: false })).toMatchObject({ fits: false, height: 216 });
  });
});
