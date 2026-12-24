import { expect, it } from "vitest";
import { sizeOf, spreadOf, widthFrom, widthOf } from "./block-frame";

it.each([414, 700, 926, 1278])("the hand can choose each width, with room for %i px", (room) => {
  for (const width of [320, 360, 768, 1000, 1280])
    expect(widthOf(spreadOf(width, room), room)).toBe(width);
});

it("the edge follows the hand while the window has room, and never leaves its stage", () => {
  expect(spreadOf(600, 926)).toBe(600);
  expect(spreadOf(1280, 926)).toBe(926 + 48);
});

it("no window is narrower than a phone's or wider than a desktop's", () => {
  expect(widthOf(10, 926)).toBe(320);
  expect(widthOf(5000, 926)).toBe(1280);
});

it("keeps the width in the address: by its name, or as a number", () => {
  for (const [size, width] of [
    ["", 1280],
    ["tablet", 768],
    ["phone", 360],
    ["600", 600],
  ] as const) {
    expect(widthFrom(size)).toBe(width);
    expect(sizeOf(width)).toBe(size);
  }
  // An address may say anything.
  expect(["watch", "40", "9999", "-5", "1e3"].map(widthFrom)).toEqual([
    1280, 320, 1280, 1280, 1280,
  ]);
});
