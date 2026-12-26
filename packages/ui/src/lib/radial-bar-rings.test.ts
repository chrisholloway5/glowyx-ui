import { describe, expect, it } from "vitest";
import { namesFrom, readRings, ringArcs, ringBox, ringMax } from "./radial-bar-rings.js";

const read = (data: readonly object[], keys = ["done"]) =>
  readRings(data, { index: "name", idKey: "name", keys, other: "Other" });
const rows = (...values: (number | null)[]) =>
  values.map((done, i) => ({ name: `Row ${i + 1}`, done }));
const box = (count: number, more: Partial<Parameters<typeof ringBox>[0]> = {}) =>
  ringBox({
    count,
    size: "md",
    sweep: 270,
    thickness: "md",
    center: false,
    pressed: false,
    ...more,
  });
const arcs = (value: number, more: Partial<Parameters<typeof ringArcs>[0]> = {}) =>
  ringArcs({
    ring: { inner: 80, outer: 100, middle: 90 },
    values: [value],
    max: 100,
    sweep: 270,
    round: false,
    reveal: 1,
    ...more,
  });

describe("readRings", () => {
  it("has a ring for each of eight rows, and merges the smallest of more", () => {
    expect(read(rows(1, 2, 3, 4, 5, 6, 7, 8))).toHaveLength(8);
    const nine = read(rows(9, 1, 8, 7, 6, 5, 4, 3, 2));
    expect(nine).toHaveLength(8);
    expect(nine.map(({ name }) => name)).not.toContain("Row 2");
    expect(nine.at(-1)).toEqual({ row: -1, id: "Other", name: "Other", values: [3], total: 3 });
  });

  it("takes a negative value as missing, and keeps zero", () => {
    expect(read(rows(-4, 0, null)).map(({ total }) => total)).toEqual([null, 0, null]);
  });

  it("adds up what stands on one ring, without what is missing", () => {
    const [both, one] = read(
      [
        { name: "A", done: 3, planned: 4 },
        { name: "B", done: 3, planned: null },
      ],
      ["done", "planned"],
    );
    expect([both?.total, one?.total]).toEqual([7, 3]);
  });
});

describe("ringMax", () => {
  it("ends where an axis would, or where it is told to", () => {
    expect(ringMax(read(rows(62, 18)), undefined)).toBe(80);
    expect(ringMax(read(rows(62, 18)), 100)).toBe(100);
    expect(ringMax(read(rows(0)), 0)).toBeGreaterThan(0);
  });
});

describe("ringBox", () => {
  it("keeps a hole, a larger one with a text in it", () => {
    expect(box(8).hole).toBeGreaterThan(30);
    expect(box(8, { center: true }).hole).toBeGreaterThan(box(8).hole);
    const [first, second] = box(2).rings;
    expect(first?.outer).toBe(128);
    expect(second?.outer).toBeLessThan(first?.inner ?? 0);
  });

  it("has rings far enough apart to press three names, in the smallest size too", () => {
    expect(box(3, { size: "sm" }).pitch).toBeLessThan(24);
    expect(box(3, { size: "sm", pressed: true }).pitch).toBeGreaterThanOrEqual(24);
  });

  it("is half as wide for half a turn", () => {
    expect(box(3, { sweep: 180 })).toMatchObject({ left: 0, width: 128 });
  });
});

describe("ringArcs", () => {
  it("tells a full ring from an empty one, all the way round too", () => {
    const full = arcs(100, { sweep: 360 });
    expect(full.whole).toBe(full.track);
    // One outline. A ring without an opening has two: its rim and its hole.
    expect(full.whole.match(/Z/g)).toHaveLength(1);
    expect(arcs(0, { sweep: 360 }).whole).toBe("");
  });

  it("draws a tiny value 4 pixels long", () => {
    expect(arcs(0.001).whole).toBe(arcs(0.5).whole);
    expect(arcs(0.001).whole).not.toBe("");
  });

  it("fills the ring past max, and says that it goes on", () => {
    expect(arcs(140).whole).toBe(arcs(100).whole);
    expect(arcs(140).chevron).not.toBe("");
    expect(arcs(100).chevron).toBe("");
    expect(arcs(140, { reveal: 0.5 }).chevron).toBe("");
  });

  it("has a part for each value, and nothing for none", () => {
    const { parts } = arcs(0, { values: [30, null, 20] });
    expect(parts.map((part) => part !== "")).toEqual([true, false, true]);
  });
});

describe("namesFrom", () => {
  it("asks for as much room as the longest name takes", () => {
    expect(namesFrom(["Chrome 62%"], box(4), false)).toBe(18);
    expect(namesFrom(["A name of thirty signs and one 62%"], box(4), false)).toBe(32);
    expect(namesFrom(["x".repeat(80)], box(4), false)).toBeNull();
  });

  it("leaves rings that are close to a legend, sooner where names are pressed", () => {
    expect(namesFrom(["A 1"], box(8), false)).toBeNull();
    expect(namesFrom(["A 1"], box(5), false)).toBe(18);
    expect(namesFrom(["A 1"], box(5), true)).toBeNull();
  });
});
