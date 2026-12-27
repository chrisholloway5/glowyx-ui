import { expect, type Page, test } from "@playwright/test";
import { settled } from "../support.js";
import { itemPage } from "./page.js";

const { open } = itemPage("use-text-selection");

const bar = (page: Page) => page.getByRole("dialog", { name: "Selected text" });
const selected = (page: Page) => page.evaluate(() => String(getSelection()));

/** How far the bar stands below the words. */
async function gap(page: Page) {
  await settled(bar(page));
  const box = await bar(page).boundingBox();
  const words = await page.evaluate(
    () => getSelection()?.getRangeAt(0).getBoundingClientRect().bottom ?? 0,
  );
  return (box?.y ?? 0) - words;
}
/** To the pixel, whichever way a browser rounds a half. */
const expectBelow = (page: Page) =>
  expect.poll(async () => Math.abs((await gap(page)) - 12)).toBeLessThanOrEqual(1);

test("the bar follows the words while the page and the box round them scroll @engines", async ({
  page,
}) => {
  await open(page, "Letter");
  await page.locator("#line-6").dblclick({ position: { x: 10, y: 12 } });
  await expect(bar(page)).toBeVisible();
  // It takes no focus, so the words stay selected and Ctrl+C copies them.
  expect((await selected(page)).trim()).toBe("Line");
  await expectBelow(page);

  await page.getByTestId("letter").evaluate((box) => box.scrollBy(0, 48));
  await expectBelow(page);
  await page.evaluate(() => scrollBy(0, 100));
  await expectBelow(page);

  // The words have left their box: a bar for what nobody sees would stand on something else.
  await page.getByTestId("letter").evaluate((box) => box.scrollBy(0, 300));
  await expect(bar(page)).toBeHidden();
  await page.getByTestId("letter").evaluate((box) => box.scrollTo(0, 48));
  await expect(bar(page)).toBeVisible();

  await bar(page).getByRole("button", { name: "Quote" }).click();
  await expect(page.getByRole("status")).toHaveText("Line");
  await expect(bar(page)).toHaveCount(0);
});

test("the bar follows words that stand bare in the box that scrolls @engines", async ({ page }) => {
  await open(page, "Bare");
  await page.getByTestId("letter").dblclick({ position: { x: 10, y: 132 } });
  await expectBelow(page);
  await page.getByTestId("letter").evaluate((box) => box.scrollBy(0, 48));
  await expectBelow(page);
});

test("a triple press and Shift with the arrows make a selection too @engines", async ({ page }) => {
  await open(page, "Letter");
  await page.locator("#line-2").click({ clickCount: 3, position: { x: 10, y: 12 } });
  await expect(bar(page)).toBeVisible();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+ArrowLeft");
  const words = (await selected(page)).trim();
  await page.waitForTimeout(400);
  await bar(page).getByRole("button", { name: "Quote" }).click();
  await expect(page.getByRole("status")).toHaveText(words);
  await page.locator("#line-3").dblclick({ position: { x: 10, y: 12 } });
  await expect(bar(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(bar(page)).toHaveCount(0);
  expect(await selected(page)).toBe("");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 700 } });

  test("a tap on the bar still has the words @engines", async ({ page }) => {
    await open(page, "Letter");
    // As the handles of a phone do it: the selection changes and no pointer tells of it.
    await page.evaluate(() => {
      const words = document.getElementById("line-3")?.firstChild as Text;
      getSelection()?.setBaseAndExtent(words, 0, words, 6);
    });
    await expect(bar(page)).toBeVisible();
    await bar(page).getByRole("button", { name: "Quote" }).tap();
    await expect(page.getByRole("status")).toHaveText("Line 3");
    await expect(bar(page)).toHaveCount(0);
  });
});
