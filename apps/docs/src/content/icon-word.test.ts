import { expect, it } from "vitest";
import { iconsTitle, iconWord } from "./icon-word.ts";

it("puts a category before the word icons", () => {
  const titles = ["Arrows", "Files", "Time", "AI", "Business", "Status"];
  expect(titles.map(iconWord)).toEqual(["arrow", "file", "time", "AI", "business", "status"]);
  expect(titles.map(iconsTitle)).toEqual([
    "Arrow icons",
    "File icons",
    "Time icons",
    "AI icons",
    "Business icons",
    "Status icons",
  ]);
});
