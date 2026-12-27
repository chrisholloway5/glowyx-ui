import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const open = (page: Page, props: Record<string, unknown> = {}, more: object = {}) =>
  openPiece(page, { id: "delivery-returns", show: "block" }, { props, ...more });

const top = async (page: Page, name: string) =>
  (await page.getByRole("heading", { name }).boundingBox())?.y ?? 0;

test("another country is chosen with the keys, and its prices take the place of the others", async ({
  page,
}) => {
  await open(page);
  const choice = page.getByRole("combobox", { name: "Where does it go?" });
  await expect(page.locator("dl")).toContainText("€5.90");
  await choice.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(choice).toContainText("Germany");
  await expect(choice).toBeFocused();
  await expect(page.locator("dl")).toContainText("€7.90");
});

test("the two halves stand beside each other, and below each other on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  expect(await top(page, "Sending it back")).toBe(await top(page, "Getting it to you"));
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await top(page, "Sending it back")).toBeGreaterThan(
    (await top(page, "Getting it to you")) + 200,
  );
});

test("nothing runs out at 320 px with text of twice the size", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, { look: "all" });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
});
