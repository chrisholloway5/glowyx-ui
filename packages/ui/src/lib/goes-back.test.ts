import { expect, it } from "vitest";
import { goesBack } from "./goes-back.js";

const input = (type: string) => Object.assign(document.createElement("input"), { type });
const press = (key: string, target: EventTarget, more = {}) =>
  goesBack({ key, target, altKey: false, ctrlKey: false, metaKey: false, ...more });

it("knows the key that goes back a page, where nothing can be taken away with it", () => {
  expect(press("Backspace", input("range"))).toBe(true);
  expect(press("Backspace", input("text"))).toBe(false);
  expect(press("Backspace", document.createElement("div"))).toBe(false);
  expect(press("Delete", input("range"))).toBe(false);
});

it("leaves the browser's shortcuts alone", () => {
  for (const more of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }])
    expect(press("Backspace", input("range"), more)).toBe(false);
});
