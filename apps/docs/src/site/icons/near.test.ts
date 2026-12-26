import { describe, expect, it } from "vitest";
import { rangeOf } from "./near.ts";

/** Rows of ten, a hundred pixels each, in a window of a thousand. */
const range = (count: number, top: number) =>
  rangeOf({ count, columns: 10, row: 100, top, height: 1000 });

describe("the icons near the window", () => {
  it("are those in it and some rows beyond, from the first of a row on", () => {
    expect(range(10_000, 0)).toEqual([0, 200]);
    expect(range(10_000, -5000)).toEqual([400, 680]);
    expect(range(10_000, 500)).toEqual([0, 160]);
  });

  it("stay the same while somebody scrolls a little", () => {
    expect(range(10_000, -5010)).toEqual(range(10_000, -5150));
  });

  it("end with the list", () => {
    expect(range(13, 0)).toEqual([0, 13]);
    expect(range(1003, -9500)).toEqual([840, 1003]);
  });

  it("are none of a list far above or below", () => {
    expect(range(500, 3000)).toEqual([0, 0]);
    expect(range(500, -8000)).toEqual([0, 0]);
  });
});
