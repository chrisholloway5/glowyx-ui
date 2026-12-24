import { describe, expect, it } from "vitest";
import {
  heightAt,
  heightOfPoint,
  highestPoint,
  sheetHeights,
  sortSnapPoints,
} from "./sheet-heights.js";

const box = { screen: 800, sheet: 776, rem: 16 };

describe("heightOfPoint", () => {
  it.each([
    [0.5, 400],
    [1, 776],
    [320, 320],
    ["320px", 320],
    ["20rem", 320],
    [" 2.5rem ", 40],
    [2000, 776],
    [-3, 0],
  ])("%j shows %dpx", (point, height) => {
    expect(heightOfPoint(point, box)).toBe(height);
  });

  it.each(["", "half", "50%", "20em", Number.NaN])("%j says nothing", (point) => {
    expect(heightOfPoint(point, box)).toBeNull();
  });
});

describe("highestPoint", () => {
  it("leaves it to CSS which one is the highest", () => {
    expect(highestPoint(["20rem", 300, 0.5])).toBe("max(20rem, 300px, 50cqh)");
    expect(highestPoint([1])).toBe("max(100cqh)");
  });
});

describe("sortSnapPoints", () => {
  it("puts points of every kind in order and leaves out what says nothing", () => {
    expect(sortSnapPoints([1, "10rem", 0.5, "tall", 300])).toEqual(["10rem", 300, 0.5, 1]);
  });
});

describe("sheetHeights", () => {
  it("stops at the content, where several points become one", () => {
    expect(sheetHeights([1 / 4, 1 / 2, 1], { ...box, sheet: 300 })).toEqual([
      { point: 1 / 4, height: 200 },
      { point: 1, height: 300 },
    ]);
  });

  it("orders by what is measured: a share can pass a fixed height on a tall screen", () => {
    const points = [0.5, 420];
    expect(sheetHeights(points, box).map(({ point }) => point)).toEqual([0.5, 420]);
    expect(
      sheetHeights(points, { screen: 1000, sheet: 976, rem: 16 }).map(({ point }) => point),
    ).toEqual([420, 0.5]);
  });

  it("has none before anything is measured", () => {
    expect(sheetHeights([0.5, 1], { screen: 0, sheet: 0, rem: 16 })).toEqual([]);
  });
});

describe("heightAt", () => {
  it("finds the point, or the nearest height when the point has given way to another", () => {
    const low = { ...box, sheet: 300 };
    const heights = sheetHeights([1 / 4, 1 / 2, 1], low);
    expect(heightAt(heights, 1 / 4, low)).toBe(0);
    expect(heightAt(heights, 1 / 2, low)).toBe(1);
    expect(heightAt([], 1 / 2, low)).toBe(0);
  });
});
