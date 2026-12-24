import { expect, test } from "@playwright/test";
import { classesOf } from "../../../../scripts/theme/effects/sheets.ts";
import { openStyled } from "./styled-page.js";

const names = classesOf("effect-gradients");

test("every gradient is drawn, and turns", { tag: "@engines" }, async ({ page }) => {
  await openStyled(page, names.map((name) => `<p class="${name}">Words</p>`).join(""));
  const images = () =>
    page.locator("p").evaluateAll((all) => all.map((el) => getComputedStyle(el).backgroundImage));
  const before = await images();
  expect(before.filter((image) => !/^(?:linear|radial)-gradient\(/.test(image))).toEqual([]);
  expect(new Set(before).size).toBe(names.length);
  await page.addStyleTag({
    content: ":root{--glowyx-angle:90deg;--glowyx-gradient-at:50% 0%}",
  });
  const after = await images();
  expect(after.filter((image, at) => image === before[at])).toEqual([]);
});
