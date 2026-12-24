import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

// The section stands at 50, 100 in the window and is drawn at half its size.
const open = fixture(
  "../items/use-section-pointer.fixture",
  "body{margin:0}output{position:fixed;bottom:0;left:0}",
);
const said = (page: Page) => expect(page.getByTestId("said"));

test("hears the pointer over a button, and knows its place after a scroll", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.mouse.move(110, 155);
  await said(page).toHaveText("move 120,110");
  await page.mouse.down();
  await said(page).toHaveText(/press 120,110$/);
  await page.mouse.up();

  await page.evaluate(() => window.scrollTo(0, 20));
  await said(page).toHaveText(/move 120,150$/);
  await page.evaluate(() => window.scrollTo(0, 900));
  await said(page).toHaveText(/leave$/);
});

test("a dialog that lies over the section takes the pointer away", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.mouse.move(60, 110);
  await said(page).toHaveText("move 20,20");
  await page.mouse.move(120, 220);
  await said(page).toHaveText("move 20,20 | leave");
  await page.mouse.down();
  await page.mouse.up();
  // Back on the section, so that a press heard in between would stand before this move.
  await page.mouse.move(60, 110);
  await said(page).toHaveText("move 20,20 | leave | move 20,20");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("gives a press and no move", async ({ page }) => {
    await open(page);
    await page.touchscreen.tap(60, 110);
    await said(page).toHaveText("press 20,20");
  });
});
