import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("loading-overlay");
test.use({ viewport: { width: 800, height: 600 } });

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const veil = (page: Page) => page.locator("[data-slot=loading-overlay-veil]");

test("nothing gets in from the first moment, and the veil comes later", async ({ page }) => {
  await page.clock.install();
  await open(page, "Form");
  const at = await button(page, "Count").boundingBox();
  if (!at) throw new Error("no button");
  const pressCount = () => page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
  await pressCount();
  await expect(page.getByTestId("presses")).toHaveText("1");

  await page.clock.pauseAt(Date.now() + 60_000);
  await button(page, "Save").click();
  await expect(page.locator("[data-slot=loading-overlay-content]")).toHaveAttribute("inert", "");
  await page.clock.runFor(100);
  await expect(veil(page)).toHaveCount(0);
  await pressCount();
  await page.clock.runFor(200);
  await expect(veil(page)).toBeVisible();
  await pressCount();
  await expect(page.getByTestId("presses")).toHaveText("1");
});

test("the focus waits outside and comes back to where it was", async ({ page }) => {
  await open(page, "Form");
  await button(page, "Save").focus();
  await page.keyboard.press("Enter");
  await expect(veil(page)).toBeVisible();
  await expect(page.locator("[data-slot=loading-overlay]")).toBeFocused();
  // Past everything inside, to the first thing after it.
  await page.keyboard.press("Tab");
  await expect(button(page, "Finish")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.locator("[data-slot=loading-overlay-content]:focus-within")).toHaveCount(0);

  // The work ends while the focus is still in the wrapper's hands.
  await page.locator("[data-slot=loading-overlay]").focus();
  await button(page, "Finish").evaluate((element: HTMLElement) => element.click());
  await expect(veil(page)).toHaveCount(0);
  await expect(button(page, "Save")).toBeFocused();
});

test("whoever has gone on to another place stays there", async ({ page }) => {
  await open(page, "Form");
  await button(page, "Save").click();
  await expect(veil(page)).toBeVisible();
  await button(page, "Finish").focus();
  await page.keyboard.press("Enter");
  await expect(veil(page)).toHaveCount(0);
  await expect(button(page, "Finish")).toBeFocused();
});

test("a button in the indicator is the next stop of Tab", async ({ page }) => {
  await open(page, "WithCancel");
  await button(page, "Upload").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Cancel")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(button(page, "Cancel")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(veil(page)).toHaveCount(0);
  await expect(button(page, "Upload")).toBeFocused();
});

test("the indicator stays in the middle of what can be seen", async ({ page }) => {
  await open(page, "Long");
  const label = page.locator("[data-slot=loading-overlay-spinner]");
  const middle = async () => {
    const at = await label.boundingBox();
    return at ? at.y + at.height / 2 : Number.NaN;
  };
  for (const top of [0, 500, 900]) {
    await page.evaluate((y) => window.scrollTo(0, y), top);
    await expect.poll(async () => Math.abs((await middle()) - 300)).toBeLessThan(20);
  }
});

test("an empty part has room for the indicator, for as long as it works", async ({ page }) => {
  await open(page, "Empty");
  const height = () =>
    page
      .locator("[data-slot=loading-overlay]")
      .evaluate((overlay) => overlay.getBoundingClientRect().height);
  await expect(veil(page)).toBeVisible();
  expect(await height()).toBe(128);
  await button(page, "Finish").click();
  await expect.poll(height).toBe(0);
});
