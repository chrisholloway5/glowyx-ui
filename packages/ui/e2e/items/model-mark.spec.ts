import { expect, test } from "@playwright/test";
import { needs } from "./engines.js";
import { contrastNextToText, itemPage } from "./page.js";

const { open } = itemPage("model-mark");

for (const dark of [false, true]) {
  test(`the letters stand out on every tone and its pattern, ${dark ? "dark" : "light"}`, async ({
    page,
  }) => {
    const root = await open(page, "Tones", { dark });
    const lowest = await contrastNextToText(
      page,
      root.locator("[data-slot=model-mark-letters]"),
      [0],
    );
    expect(lowest).toHaveLength(42);
    expect(Math.min(...lowest)).toBeGreaterThanOrEqual(4.5);
  });
}

test("letters don't blot out the outline of a small hexagon in forced colours", async ({
  page,
  browserName,
}) => {
  needs("forced colours", browserName);
  await page.emulateMedia({ forcedColors: "active" });
  const root = await open(page, "Letters");
  // The browser puts a plate behind all text that it colours itself.
  const plates = await root
    .locator("[data-shape=hexagon] [data-slot=model-mark-letters]")
    .evaluateAll((all) => all.map((el) => getComputedStyle(el).forcedColorAdjust));
  expect(plates).toHaveLength(16);
  expect(new Set(plates)).toEqual(new Set(["none"]));
});

test("even the widest letters stay inside, in every size and shape", async ({ page }) => {
  const root = await open(page, "Letters");
  const over = await root.locator("[data-slot=model-mark]").evaluateAll((marks) =>
    marks.flatMap((mark) => {
      const letters = mark.querySelector("[data-slot=model-mark-letters]");
      if (!letters) return ["no letters"];
      const room = mark.getBoundingClientRect().width - letters.getBoundingClientRect().width;
      return room >= 0
        ? []
        : [`${mark.className.match(/size-\d+/)} ${letters.textContent} ${room}`];
    }),
  );
  expect(over).toEqual([]);
});
