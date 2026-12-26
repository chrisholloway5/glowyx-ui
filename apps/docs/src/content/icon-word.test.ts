import { expect, it } from "vitest";
import { categories } from "../../../../scripts/icons/drawing.ts";
import { iconCategory, iconsTitle, iconTitle, iconWord } from "./icon-word.ts";

it("gives each category a title that leads back to it", () => {
  expect(iconTitle("ai")).toBe("AI");
  expect(iconTitle("arrows")).toBe("Arrows");
  expect(iconTitle("favorites")).toBe("Favourites");
  for (const category of categories) expect(iconCategory(iconTitle(category))).toBe(category);
});

it("puts a category before the word icons", () => {
  const titles = ["Arrows", "Files", "Time", "AI", "Business", "Status", "Logistics"];
  expect(titles.map(iconWord)).toEqual([
    "arrow",
    "file",
    "time",
    "AI",
    "business",
    "status",
    "logistics",
  ]);
  expect(titles.map(iconsTitle)).toEqual([
    "Arrow icons",
    "File icons",
    "Time icons",
    "AI icons",
    "Business icons",
    "Status icons",
    "Logistics icons",
  ]);
});
