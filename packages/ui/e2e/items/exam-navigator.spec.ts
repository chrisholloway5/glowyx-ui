import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("exam-navigator");

const current = (page: Page) => page.locator("[data-slot=exam-navigator-question][aria-current]");

test("the keys go to a question, and from gap to gap", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Grid");
  await current(page).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("q2");
  const gaps = page.getByRole("button", { name: "20 open" });
  await gaps.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("q22");
  await expect(gaps).toBeFocused();
  await page.getByRole("button", { name: "2 marked" }).click();
  await expect(page.locator("output")).toHaveText("q31");
});

for (const name of ["Row", "RowRtl"]) {
  test(`${name}: the current question comes into view, and the page stays`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, name);
    const row = page.locator("[data-slot=exam-navigator-questions]");
    await page.getByRole("button", { name: "2 marked" }).click();
    await page.getByRole("button", { name: "2 marked" }).click();
    await expect(page.locator("output")).toHaveText("q31");
    await expect
      .poll(async () => {
        const [inner, outer] = [await current(page).boundingBox(), await row.boundingBox()];
        if (!inner || !outer) return false;
        const middle = inner.x + inner.width / 2 - (outer.x + outer.width / 2);
        return Math.abs(middle) < 3;
      })
      .toBe(true);
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });
}

test("nothing is wider than a narrow place", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Narrow");
  const exam = page.locator("[data-slot=exam-navigator]");
  expect(await exam.evaluate((nav) => nav.scrollWidth - nav.clientWidth)).toBe(0);
});
