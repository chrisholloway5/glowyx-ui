import { expect, it } from "vitest";
import { unfit } from "./read-all.ts";

it("leaves a component out only for what Figma can't show, and says all of it", () => {
  expect(unfit({})).toBeUndefined();
  expect(unfit({ "a background with a size of its own": 2 })).toBeUndefined();
  expect(unfit({ "a canvas": 1, "a border in several colours": 3, "a filter": 1 })).toBe(
    "a canvas, a filter",
  );
});
