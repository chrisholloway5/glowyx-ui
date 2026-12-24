import { describe, expect, it } from "vitest";
import {
  type FunnelWords,
  funnelSpans,
  funnelTexts,
  jointPath,
  totalOf,
  writeRate,
} from "./funnel-chart-steps.js";

const words: FunnelWords = {
  parts: [],
  noValueLabel: "No data",
  locale: "en-US",
  write: String,
  rate: "both",
  highlightDrop: false,
  rateLabel: "{rate} of {name}",
  dropLabel: "{count} lost",
  gainLabel: "{count} more",
  largestDropLabel: "Largest loss: {count}",
};

describe("totalOf", () => {
  it("adds what is known, and is null when nothing is", () => {
    const values = [
      [1, null, null],
      [2, 3, null],
    ];
    expect([0, 1, 2].map((row) => totalOf(values, row))).toEqual([3, 3, null]);
  });
});

describe("funnelSpans", () => {
  it("measures from the widest step, around the middle or from one edge", () => {
    const values = [[50, 100]];
    expect(funnelSpans(values, 2, "center")).toEqual([
      [{ at: 25, size: 50 }],
      [{ at: 0, size: 100 }],
    ]);
    expect(funnelSpans(values, 2, "start")[0]).toEqual([{ at: 0, size: 50 }]);
    expect(funnelSpans(values, 2, "center", 0.5)[1]).toEqual([{ at: 25, size: 50 }]);
  });

  it("takes no room for missing, zero and negative values", () => {
    expect(funnelSpans([[null, 0, -5]], 3, "center").flat()).toEqual([
      { at: 50, size: 0 },
      { at: 50, size: 0 },
      { at: 50, size: 0 },
    ]);
  });
});

describe("jointPath", () => {
  it("leads from one span to the other", () => {
    const [from, to] = [
      { at: 0, size: 100 },
      { at: 25, size: 50 },
    ];
    expect(jointPath(from, to, false)).toBe("M0 0H100L75 100H25Z");
    expect(jointPath(from, to, true)).toMatch(/^M0 0H100C.*75 100H25C.*0 0Z$/);
  });
});

describe("writeRate", () => {
  it("never rounds to nobody or to all", () => {
    expect(
      [0.00012, 0.0967, 0.35, 0.997, 1, 1.12, 0].map((rate) => writeRate(rate, "en-US")),
    ).toEqual(["0.012%", "9.7%", "35%", "99.7%", "100%", "112%", "0%"]);
    expect([0.9997, 0.99996, 1.0002].map((rate) => writeRate(rate, "en-US"))).toEqual([
      "99.97%",
      "99.996%",
      "100.02%",
    ]);
  });
});

describe("funnelTexts", () => {
  it("writes a dash after a step of nobody, and nothing beside a missing one", () => {
    const texts = funnelTexts(["A", "B", "C", "D"], [[10, 0, 4, null]], words);
    expect(texts.map(({ previous }) => previous?.text)).toEqual([undefined, "0%", "–", undefined]);
    expect(texts[2]).toMatchObject({ first: { words: "40% of A" }, change: "4 more" });
    expect(texts[3]).toMatchObject({ first: undefined, change: undefined });
  });

  it("marks the largest loss once", () => {
    const texts = funnelTexts(["A", "B", "C"], [[30, 20, 10]], {
      ...words,
      rate: "none",
      highlightDrop: true,
    });
    expect(texts.map(({ change }) => change)).toEqual([undefined, "Largest loss: 10", undefined]);
  });

  it("says everything in words, with the parts of a split", () => {
    const texts = funnelTexts(
      ["A", "B", "C"],
      [
        [10, 5, null],
        [10, null, null],
      ],
      { ...words, parts: ["Web", "App"] },
    );
    expect(texts.map((text) => text.words)).toEqual([
      "20, Web 10, App 10",
      "5, Web 5, App No data, 25% of A, 15 lost",
      "No data",
    ]);
    expect(texts[2]?.parts).toEqual([]);
  });
});
