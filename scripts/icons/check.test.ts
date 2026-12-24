import { describe, expect, it } from "vitest";
import { doubles, inspect } from "./check.ts";
import { type Drawing, drawing, readDrawing } from "./drawing.ts";
import { parsePath } from "./geometry.ts";
import { nearest, nodeSubpaths, trace } from "./lucide.ts";

const make = (shapes: unknown[], more: object = {}, id = "x"): Drawing =>
  drawing(
    { id, title: "X", category: "files", tags: ["one", "two", "three", "four"], shapes, ...more },
    id,
  );
const names = async (shapes: unknown[], more?: object) =>
  (await inspect(make(shapes, more)))
    .filter(({ level }) => level === "mend")
    .map(({ name }) => name);

const square = { role: "body", rect: [3.75, 3.75, 16.5, 16.5, 3.75] };
const level = (y: number) => ({ role: "cut", line: [7.5, y, 16.5, y] });

describe("inspect", () => {
  it("has nothing against a drawing that keeps to the guide", async () => {
    expect(await inspect(make([square, level(8.25), level(12.75)]))).toEqual([]);
  });

  it("stops at a file that is wrong", async () => {
    expect(await inspect(make([{ role: "body" }]))).toEqual([
      { name: "file", level: "mend", text: expect.stringContaining("shape 1") },
    ]);
  });

  it("wants ink inside the margin, large enough and in the middle", async () => {
    expect(await names([{ role: "body", circle: [12, 12, 11.25] }])).toContain("area");
    expect(await names([{ role: "body", circle: [12, 12, 6.75] }])).toContain("size");
    expect(await names([{ role: "body", rect: [2.25, 2.25, 16.5, 16.5, 3.75] }])).toEqual([
      "centre",
    ]);
  });

  it("doesn't count a badge when it looks for the middle", async () => {
    expect(await names([{ part: "file" }, { part: "badge-plus" }])).toEqual([]);
  });

  it("wants straight lines on whole pixels", async () => {
    const off = { role: "body", rect: [3, 3, 18, 18, 3.75] };
    const [complaint] = await inspect(make([off]));
    expect(complaint).toMatchObject({ name: "pixels", level: "mend" });
    expect(complaint?.text).toContain("x 21, y 21");
  });

  it("wants shapes to touch or to keep their distance", async () => {
    expect(await names([square, level(6)])).toContain("gap");
    expect(await names([square, { role: "cut", line: [3.75, 9.75, 20.25, 9.75] }])).toEqual([]);
  });

  it("knows what the solid style would lose", async () => {
    const lost = { role: "cut", line: [2.25, 21.75, 21.75, 21.75] };
    const bar = { role: "body", rect: [2.25, 5.25, 19.5, 12, 3.75] };
    expect(await names([bar, lost])).toContain("cut");
    expect(await names([square, { ...level(12.75), role: "line" }])).toContain("line");
  });

  it("finds openings that bold closes", async () => {
    const small = { role: "cut", circle: [12, 12, 1.25] };
    expect(await names([square, small])).toContain("opening");
  });

  it("weighs the ink", async () => {
    const lines = [5.25, 8.25, 11.25, 14.25, 17.25].flatMap((at) => [
      { role: "line", line: [2.25, at, 21.75, at] },
      { role: "line", line: [at, 2.25, at, 21.75] },
    ]);
    expect(await names(lines)).toContain("weight");
  });

  it("takes a reason for an exception, and asks to drop one that isn't needed", async () => {
    const small = [{ role: "body", circle: [12, 12, 6.75] }];
    expect(await names(small, { allow: { size: "a dot is a small thing" } })).toEqual([]);
    expect(await names([square], { allow: { size: "a dot is a small thing" } })).toEqual(["allow"]);
  });

  it("takes a reason for a double, and asks to drop it once the double is gone", async () => {
    const complaints = async (one: Drawing, twins?: string[]) =>
      (await inspect(one, twins)).map(({ name }) => name);
    expect(await complaints(make([square]), ["y"])).toContain("double");
    const reason = make([square], { allow: { double: "the badges set them apart" } });
    const others = async (twins?: string[]) =>
      (await complaints(reason, twins)).filter((name) => name === "double" || name === "allow");
    expect(await others(["y"])).toEqual([]);
    expect(await others([])).toEqual(["allow"]);
    expect(await others()).toEqual([]);
  });
});

describe("nearest", () => {
  const others = new Map([
    ["wave", trace(parsePath("M3 12c3-8 6-8 9 0s6 8 9 0"))],
    [
      "box",
      trace(nodeSubpaths([["rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }]])),
    ],
  ]);

  it("finds a copy, also one that was moved and made smaller", () => {
    const copy = nearest(trace(parsePath("M5 9c2-5.33 4-5.33 6 0s4 5.33 6 0")), others);
    expect(copy[0]?.name).toBe("wave");
    expect(copy[0]?.share).toBeGreaterThan(0.95);
  });

  it("leaves another solution alone", () => {
    const own = nearest(trace(parsePath("M3 6L21 18M3 18L21 6")), others);
    expect(own[0]?.share ?? 0).toBeLessThan(0.7);
  });
});

it("finds drawings that can hardly be told apart, but not the members of a family", async () => {
  const twins = [make([square, level(8.25)], {}, "one"), make([square, level(8.5)], {}, "two")];
  expect(await doubles(twins)).toEqual(
    new Map([
      ["one", ["two"]],
      ["two", ["one"]],
    ]),
  );
  const family = ["file", "file-plus", "file-check", "file-text"].map((id) => readDrawing(id));
  expect((await doubles(family)).size).toBe(0);
});
