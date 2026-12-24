import { describe, expect, it } from "vitest";
import {
  fitsOn,
  leaderPath,
  mergeSlices,
  type NamePlace,
  type PieName,
  pieArcs,
  pieBox,
  pieMarks,
  placeNames,
  readSlices,
  type Slice,
  sliceColors,
  writeShares,
} from "./pie-chart-layout.js";

const slices = (...values: (number | null)[]): Slice[] =>
  values.map((value, row) => ({ row, id: `s${row}`, name: `Slice ${row}`, value }));
const name = (middle: number, text = "Name"): PieName => ({
  middle,
  out: 0,
  parts: { name: text, text: "20%" },
});
/** How far from the pie's middle a line bends. */
const reachOf = (place: NamePlace | undefined) => {
  const [, x, y] = place?.leader.match(/L(-?[\d.]+) (-?[\d.]+)/) ?? [];
  return Math.hypot(Number(x), Number(y));
};
const room = pieBox("md", false);

describe("mergeSlices", () => {
  it("merges the smallest and leaves what isn't drawn where it is", () => {
    const merged = mergeSlices(slices(5, null, 1, 9, 2), 2, "Other");
    expect(merged.map((slice) => [slice.name, slice.value])).toEqual([
      ["Slice 0", 5],
      ["Slice 1", null],
      ["Slice 3", 9],
      ["Other", 3],
    ]);
  });

  it("keeps the name of a single one left", () => {
    expect(mergeSlices(slices(1, 5, 9), 2, "Other").map((slice) => slice.name)).toEqual([
      "Slice 1",
      "Slice 2",
      "Slice 0",
    ]);
  });
});

describe("readSlices", () => {
  const data = [
    { id: "a", name: "A", count: 1 },
    { id: "b", name: "B", count: null },
    { id: "c", name: "C", count: 5 },
    { id: "d", name: "D", count: 5 },
  ];
  const fields = { index: "name", idKey: "id", key: "count", max: 5, other: "Other" };

  it("sorts by the number, equal ones as given and missing ones last", () => {
    const { given, slices: drawn, sum } = readSlices(data, { ...fields, sort: "value" });
    expect(given.map(({ id }) => id)).toEqual(["c", "d", "a", "b"]);
    expect(drawn.map(({ row }) => row)).toEqual([2, 3, 0]);
    expect(sum).toBe(11);
  });

  it("keeps a missing one in the table's rows", () => {
    const { rows, values } = readSlices(data, { ...fields, sort: "data" });
    expect(rows.map(({ name }) => name)).toEqual(["A", "B", "C", "D"]);
    expect(values).toEqual([1, 5, 5]);
  });
});

describe("writeShares", () => {
  it("adds up to 100, and never writes nothing", () => {
    expect(writeShares([1, 1, 1], "en-US")).toEqual(["34%", "33%", "33%"]);
    expect(writeShares([1, 9999], "en-US")).toEqual(["<1%", "100%"]);
  });
});

describe("pieArcs", () => {
  it("covers a disc or its upper half", () => {
    expect(pieArcs([1, 1], false)).toMatchObject([
      { start: 0, end: 180 },
      { start: 180, end: 360 },
    ]);
    expect(pieArcs([1, 1], true)).toMatchObject([
      { start: -90, end: 0 },
      { start: 0, end: 90 },
    ]);
  });
});

describe("pieMarks", () => {
  const options = { half: false, radius: 100, explode: [], picked: -1, inside: true };
  const texts = (count: number) => Array(count).fill({ name: "Name", text: "50%" });

  it("pulls out what is exploded, and a little what is picked", () => {
    const marks = pieMarks(slices(1, 1, 1), texts(3), { ...options, explode: ["s0"], picked: 1 });
    expect(marks.map(({ out }) => Math.round(out))).toEqual([6, 4, 0]);
  });

  it("keeps the text of a small slice off it", () => {
    const marks = pieMarks(slices(50, 1), texts(2), options);
    expect(marks.map(({ inside }) => inside)).toEqual([true, false]);
  });

  it("writes in the middle of a single slice, which stays where it is", () => {
    const [mark] = pieMarks(slices(1), texts(1), { ...options, explode: ["s0"] });
    expect(mark).toMatchObject({ x: 0, y: 0, out: 0, middle: 90, inside: true });
  });
});

describe("sliceColors", () => {
  it("gives a row its own colour from a full list, whichever others are drawn", () => {
    expect(sliceColors([slices(1, 2, 3)[2] as Slice], 3, ["red", "green", "blue"])).toEqual([
      "blue",
    ]);
  });

  it("starts a short list again, but not beside the same colour", () => {
    expect(sliceColors(slices(1, 1, 1, 1), 4, ["red", "green", "blue"]).at(-1)).toBe("green");
    // Nor do nine slices in the eight chart colours.
    const nine = sliceColors(slices(1, 1, 1, 1, 1, 1, 1, 1, 1), 9, undefined);
    expect(nine[8]).not.toBe(nine[0]);
  });
});

describe("fitsOn", () => {
  it("wants all of the text inside", () => {
    const half = { start: 0, end: 180, inner: 0, outer: 100 };
    expect(fitsOn(["Search", "50%"], { x: 50, y: 0 }, half)).toBe(true);
    expect(fitsOn(["Search", "50%"], { x: 10, y: 0 }, half)).toBe(false);
    expect(fitsOn(["A name much too long for it"], { x: 50, y: 0 }, half)).toBe(false);
  });
});

describe("placeNames", () => {
  it("puts each on its slice's side, level with it where there is room", () => {
    const placed = placeNames([name(90), name(270)], room, 0);
    expect(placed).toMatchObject([
      { middle: 90, side: 1, top: 100, leader: "M88 0L93 0L104 0" },
      { middle: 270, side: -1, top: 100, leader: "M-88 0L-93 0L-104 0" },
    ]);
  });

  it("keeps the order of the slices from the top down, with the outer lines nearest the top", () => {
    const placed = placeNames([name(340), name(350), name(359)], room, 0) ?? [];
    expect(placed.map(({ middle }) => middle)).toEqual([359, 350, 340]);
    placed.slice(1).forEach((each, i) => {
      expect(each.top - (placed[i]?.top ?? 0)).toBeGreaterThanOrEqual(32);
      expect(reachOf(each)).toBeLessThan(reachOf(placed[i]));
    });
  });

  it("leaves a little space between names where there is room", () => {
    const [first, second] = placeNames([name(90), name(91)], room, 0) ?? [];
    expect((second?.top ?? 0) - (first?.top ?? 0)).toBe(36);
    // Six names of 32 fill 192 of 200.
    const six = placeNames(
      [30, 60, 80, 100, 120, 150].map((at) => name(at)),
      room,
      0,
    );
    expect(six).toHaveLength(6);
    expect(six?.at(-1)?.top).toBeLessThanOrEqual(room.height - 16);
  });

  it("leads the line out of a slice that is pulled far out", () => {
    const large = pieBox("lg", true);
    const [place] = placeNames([{ ...name(0), out: 14.4 }], large, 0) ?? [];
    expect(reachOf(place)).toBeGreaterThan(large.radius + 14.4);
  });

  it("answers null when a side has more names than room", () => {
    expect(
      placeNames(
        [40, 60, 80, 100, 120, 140, 160].map((at) => name(at)),
        room,
        0,
      ),
    ).toBeNull();
  });

  it("gives a long name up to three lines", () => {
    const long =
      "A name of a great many words that goes on for much longer than anybody would read";
    expect(placeNames([name(90, long)], room, 0)?.[0]?.lines).toBe(3);
  });
});

describe("leaderPath", () => {
  it("goes straight where that is clear of the pie, and else around it", () => {
    expect(leaderPath(90, 88, 96, 104, 5)).toBe("M88 0L96 0L104 5");
    expect(leaderPath(0, 88, 96, 104, 0)).toBe("M0 -88L0 -96A96 96 0 0 1 96 0L104 0");
    expect(leaderPath(360, 88, 96, -104, 0)).toContain("A96 96 0 0 0 -96 0");
  });
});
