import { expect, it } from "vitest";
import { listOf, stepsOf, wordsOf } from "./shortcut-words.js";

it("takes one shortcut or several, and a sequence apart", () => {
  expect(listOf("mod+k")).toEqual(["mod+k"]);
  expect(listOf(["f1", "?"])).toEqual(["f1", "?"]);
  expect(stepsOf(" g then  h ")).toEqual(["g", "h"]);
});

it("reads a long row of spaces at once", () => {
  const began = performance.now();
  expect(stepsOf(`g${" ".repeat(100_000)}h`)).toHaveLength(1);
  expect(performance.now() - began).toBeLessThan(1000);
});

it("says the keys of a step in the order they are drawn, for each system", () => {
  expect(wordsOf("mod+shift+p", false)).toEqual(["Control", "Shift", "P"]);
  expect(wordsOf("mod+alt+p", true)).toEqual(["Command", "Option", "P"]);
  expect(wordsOf("alt+arrowup", false)).toEqual(["Alt", "Arrow Up"]);
});

it("names a sign that a screen reader would pass over, also in words of one's own", () => {
  expect(wordsOf("?", false)).toEqual(["Question mark"]);
  expect(wordsOf("mod+?", false, { control: "Strg", "?": "Fragezeichen" })).toEqual([
    "Strg",
    "Fragezeichen",
  ]);
});
