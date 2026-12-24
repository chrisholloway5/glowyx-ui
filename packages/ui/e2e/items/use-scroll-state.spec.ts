import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-scroll-state.fixture");

const says = (page: Page, name: string) => expect(page.getByTestId(`${name}-says`));
const scroll = (page: Page, name: string, to: { top?: number; left?: number }) =>
  page.getByTestId(name).evaluate((el, to) => el.scrollTo(to), to);

test("follows the page", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await says(page, "page").toHaveText("start more 0.00");
  await page.evaluate(() => scrollTo(0, 5));
  await says(page, "page").toHaveText(/^more 0\.00$/);
  await page.evaluate(() => scrollTo(0, 400));
  await says(page, "page").toHaveText(/^more forward 0/);
  await page.evaluate(() => scrollTo(0, 1e6));
  await says(page, "page").toHaveText("end more forward 1.00");
  await page.evaluate(() => scrollTo(0, 0));
  await says(page, "page").toHaveText("start more back 0.00");
  // A taller window leaves nothing to scroll, and no scroll event says so.
  await page.setViewportSize({ width: 800, height: 4000 });
  await says(page, "page").toHaveText(/^start end/);
});

test("notices what is added to an area", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await says(page, "list").toHaveText("start end 0.00");
  await page.getByRole("button", { name: "Add at the end" }).click();
  await says(page, "list").toHaveText("start more 0.00");
  await scroll(page, "list", { top: 300 });
  await says(page, "list").toHaveText("end more forward 1.00");
  await page.getByRole("button", { name: "Add at the end" }).click();
  await says(page, "list").toHaveText(/^more forward 0/);
});

test("doesn't take the browser's own scrolling for a move", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Add at the end" }).click();
  await scroll(page, "list", { top: 200 });
  // Two moves within one frame would be one.
  await says(page, "list").toHaveText(/forward/);
  await scroll(page, "list", { top: 150 });
  await says(page, "list").toHaveText(/back/);
  await page.getByRole("button", { name: "Add above" }).click();
  // The browser holds what is read in its place.
  await expect
    .poll(() => page.getByTestId("list").evaluate((el) => Math.round(el.scrollTop)))
    .toBe(230);
  await says(page, "list").toHaveText(/^more back 0\.\d+$/);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`counts a row from its start, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await open(page, { dir });
    const sign = dir === "rtl" ? -1 : 1;
    await says(page, "row").toHaveText("start more 0.00");
    await scroll(page, "row", { left: 100 * sign });
    await says(page, "row").toHaveText("more forward 0.25");
    await scroll(page, "row", { left: 400 * sign });
    await says(page, "row").toHaveText("end more forward 1.00");
  });
}

test("knows that a reversed column begins at its end", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await says(page, "chat").toHaveText("end more 1.00");
  await scroll(page, "chat", { top: -400 });
  await says(page, "chat").toHaveText("start more back 0.00");
});
