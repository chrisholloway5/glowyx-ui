import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-roving-focus.fixture");
const tag = "@engines";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** Presses each key and expects the focus on the button beside it. */
async function walk(page: Page, steps: readonly (readonly [key: string, name: string])[]) {
  for (const [key, name] of steps) {
    await page.keyboard.press(key);
    await expect(button(page, name)).toBeFocused();
  }
}

const setWidth = (page: Page, width: number) =>
  page.getByTestId("tiles").evaluate((element, px) => {
    element.style.width = `${px}px`;
  }, width);

for (const dir of ["ltr", "rtl"] as const) {
  test(`keeps the column however many tiles fit, ${dir}`, async ({ page }) => {
    const onwards = dir === "ltr" ? "ArrowRight" : "ArrowLeft";
    await open(page, { dir });
    // Three in a row: 1 2 3, 4 5, then below the heading 6 7 8, 9 10 11.
    await setWidth(page, 200);
    await button(page, "tile 2").focus();
    await walk(page, [
      ["ArrowDown", "tile 5"],
      ["ArrowDown", "tile 7"],
      ["End", "tile 8"],
      // The short row has nothing in the third column.
      ["ArrowUp", "tile 3"],
      [onwards, "tile 1"],
      ["Control+End", "tile 11"],
    ]);
    // Four in a row: 1 2 3 4, 5, then 6 7 8 9, 10 11.
    await setWidth(page, 270);
    await button(page, "tile 2").focus();
    await walk(page, [
      ["ArrowDown", "tile 7"],
      ["ArrowDown", "tile 11"],
      ["ArrowDown", "tile 2"],
    ]);
  });
}

test("is one stop for Tab, and comes back to the last used", async ({ page }) => {
  await open(page);
  await button(page, "tile 4").click();
  await page.keyboard.press("Tab");
  await expect(button(page, "New York")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "after")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(button(page, "tile 4")).toBeFocused();
});

test("hands on the focus of an item that goes or is disabled", { tag }, async ({ page }) => {
  await open(page);
  await button(page, "New Zealand").focus();
  await page.keyboard.press("Delete");
  await expect(button(page, "Norway")).toBeFocused();
  await page.keyboard.press("F2");
  await expect(button(page, "Oman")).toBeFocused();
  await expect(page.getByTestId("active")).toHaveText("Oman");
  await walk(page, [["ArrowLeft", "New York"]]);
});

test("presses nothing with a Space inside a typed name", { tag }, async ({ page }) => {
  await open(page);
  await button(page, "Oman").focus();
  await page.keyboard.type("new z");
  await expect(button(page, "New Zealand")).toBeFocused();
  await expect(page.getByTestId("pressed")).toHaveText("none");
});

test("leaves a text field from the edge of its text", { tag }, async ({ page }) => {
  await open(page);
  const field = page.getByLabel("Other");
  await field.focus();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(field).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(button(page, "Oman")).toBeFocused();
});
