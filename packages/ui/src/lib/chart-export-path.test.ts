import { describe, expect, it } from "vitest";
import {
  boxPath,
  identity,
  lengthOf,
  matrixText,
  multiply,
  scaleOf,
  shapePath,
  short,
  splitValue,
  transformPath,
} from "./chart-export-path.js";

const moved = { ...identity, e: 10, f: 20 };
const twice = { ...identity, a: 2, d: 2 };
const shape = (tag: string, attributes: Record<string, string>) => {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
};

describe("matrices", () => {
  it("does the second first", () => {
    expect(multiply(moved, twice)).toEqual({ a: 2, b: 0, c: 0, d: 2, e: 10, f: 20 });
    expect(multiply(twice, moved)).toEqual({ a: 2, b: 0, c: 0, d: 2, e: 20, f: 40 });
    expect(scaleOf(twice)).toBe(2);
    expect(matrixText(moved)).toBe("matrix(1 0 0 1 10 20)");
  });

  it("writes no more digits than anybody sees", () => {
    expect([short(1.23456), short(-0.001), short(3)]).toEqual([1.23, 0, 3]);
  });
});

describe("transformPath", () => {
  it.each([
    ["M0 0L10 0V5H0Z", "M10 20L20 20L20 25L10 25Z"],
    ["m1 1 2 0 0 2z", "M11 21L13 21L13 23Z"],
    ["M0,0C1,2,3,4,5,6", "M10 20C11 22 13 24 15 26"],
    // As icons are written, with nothing between the flags.
    ["M5 5a9 9 0 11-6 8", "M15 25A9 9 0 1 1 9 33"],
    ["M.5.5l-1-1", "M10.5 20.5L9.5 19.5"],
  ])("moves %s", (path, wanted) => {
    expect(transformPath(path, moved)).toBe(wanted);
  });

  it("turns an arc round in a mirror, and grows its radii", () => {
    expect(transformPath("M0 0A5 5 0 0 1 10 0", { ...identity, a: -2, d: 2 })).toBe(
      "M0 0A10 10 180 0 0 -20 0",
    );
  });

  it("stops at what it can't read", () => {
    expect(transformPath("M0 0L5 5 nonsense", identity)).toBe("M0 0L5 5");
    expect(transformPath("", identity)).toBe("");
  });
});

describe("shapePath", () => {
  it("knows every shape", () => {
    expect(shapePath(shape("path", { d: "M1 2" }))).toBe("M1 2");
    expect(shapePath(shape("line", { x1: "1", y1: "2", x2: "3", y2: "4" }))).toBe("M1 2L3 4");
    expect(shapePath(shape("polygon", { points: "0,0 4,0 4,4" }))).toBe("M0,0 4,0 4,4Z");
    expect(shapePath(shape("circle", { cx: "5", cy: "5", r: "2" }))).toBe(
      "M3 5A2 2 0 1 1 7 5A2 2 0 1 1 3 5Z",
    );
    expect(shapePath(shape("rect", { width: "4", height: "2" }))).toBe("M0 0L4 0L4 2L0 2L0 0Z");
    expect(shapePath(shape("circle", { r: "0" }))).toBe("");
    expect(shapePath(shape("text", {}))).toBe("");
  });
});

describe("boxPath", () => {
  it("shrinks corners that don't fit, as CSS does", () => {
    const pill = [50, 50, 50, 50].map((r) => [r, r] as const);
    expect(boxPath({ x: 0, y: 0, width: 40, height: 10 }, pill)).toBe(
      "M5 0L35 0A5 5 0 0 1 40 5L40 5A5 5 0 0 1 35 10L5 10A5 5 0 0 1 0 5L0 5A5 5 0 0 1 5 0Z",
    );
    expect(boxPath({ x: 0, y: 0, width: 0, height: 10 })).toBe("");
  });
});

describe("computed values", () => {
  it("parts them outside of brackets only", () => {
    expect(splitValue("rgb(1, 2, 3) 0px, red")).toEqual(["rgb(1, 2, 3) 0px", "red"]);
    expect(splitValue("calc(50% - 1px)  4px", " ")).toEqual(["calc(50% - 1px)", "4px"]);
    expect(splitValue("")).toEqual([]);
  });

  it("works out lengths", () => {
    expect(lengthOf("25%", 80)).toBe(20);
    expect(lengthOf("calc(50% - 4px)", 80)).toBe(36);
    expect(lengthOf("-3.5px", 80)).toBe(-3.5);
    expect(lengthOf(undefined, 80)).toBe(0);
  });
});
