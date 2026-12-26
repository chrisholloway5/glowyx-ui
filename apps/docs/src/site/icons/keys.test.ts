import { describe, expect, it } from "vitest";
import { type Place, placeAt } from "./keys.ts";

/** Seven icons in rows of three, then two, then five. */
const counts = [7, 2, 5];
const press = (list: number, at: number, key: string, more: { ctrl?: true; rtl?: true } = {}) =>
  placeAt(counts, 3, { list, at }, { key, ctrlKey: more.ctrl ?? false, metaKey: false }, more.rtl);
const place = (list: number, at: number): Place => ({ list, at });

describe("the place that a key leads to", () => {
  it("is the icon beside it, also in the next list", () => {
    expect(press(0, 2, "ArrowRight")).toEqual(place(0, 3));
    expect(press(0, 6, "ArrowRight")).toEqual(place(1, 0));
    expect(press(1, 0, "ArrowLeft")).toEqual(place(0, 6));
    expect(press(0, 0, "ArrowLeft")).toBeUndefined();
    expect(press(2, 4, "ArrowRight")).toBeUndefined();
  });

  it("follows the way that text runs", () => {
    expect(press(0, 2, "ArrowLeft", { rtl: true })).toEqual(place(0, 3));
    expect(press(1, 0, "ArrowRight", { rtl: true })).toEqual(place(0, 6));
  });

  it("is the icon below, and at a shorter row its last one", () => {
    expect(press(0, 1, "ArrowDown")).toEqual(place(0, 4));
    expect(press(0, 5, "ArrowDown")).toEqual(place(0, 6));
    expect(press(0, 6, "ArrowDown")).toEqual(place(1, 0));
    expect(press(1, 1, "ArrowDown")).toEqual(place(2, 1));
    expect(press(2, 3, "ArrowDown")).toBeUndefined();
  });

  it("is the icon above, and in the list before that of its last row", () => {
    expect(press(0, 4, "ArrowUp")).toEqual(place(0, 1));
    expect(press(1, 0, "ArrowUp")).toEqual(place(0, 6));
    expect(press(1, 1, "ArrowUp")).toEqual(place(0, 6));
    expect(press(2, 2, "ArrowUp")).toEqual(place(1, 1));
    expect(press(0, 1, "ArrowUp")).toBeUndefined();
  });

  it("is an end of the row, or with Ctrl of everything", () => {
    expect(press(0, 4, "Home")).toEqual(place(0, 3));
    expect(press(0, 4, "End")).toEqual(place(0, 5));
    expect(press(0, 6, "End")).toEqual(place(0, 6));
    expect(press(1, 1, "Home", { ctrl: true })).toEqual(place(0, 0));
    expect(press(1, 1, "End", { ctrl: true })).toEqual(place(2, 4));
    expect(press(1, 1, "ArrowDown", { ctrl: true })).toBeUndefined();
    expect(press(1, 1, "a")).toBeUndefined();
  });
});
