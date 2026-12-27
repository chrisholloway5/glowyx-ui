import { expect, it } from "vitest";
import { letterOf } from "./key-letter.js";

it.each([
  ["a letter", "s", "KeyS", "s"],
  ["a capital", "S", "KeyS", "s"],
  ["a French A, in the place of the Q", "a", "KeyQ", "a"],
  ["a Russian letter in the place of the Z", "я", "KeyZ", "z"],
  ["a Greek letter in the place of the A", "α", "KeyA", "a"],
  ["the semicolon of a Dvorak keyboard in the place of the Z", ";", "KeyZ", ";"],
  ["a key with a name", "Enter", "Enter", "enter"],
])("takes %s", (_, key, code, letter) => {
  expect(letterOf({ key, code })).toBe(letter);
});
