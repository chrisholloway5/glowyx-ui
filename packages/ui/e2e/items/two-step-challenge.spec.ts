import { expect, type Page, test } from "@playwright/test";
import { listen } from "./heard.js";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "two-step-challenge", show: "block" };

const button = (page: Page, name: string) => page.getByRole("button", { name });
const title = (page: Page) => page.getByRole("heading", { level: 1 });
const others = (page: Page) => button(page, "Try another way");

test("gets to another way and back by the keyboard alone", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, show);
  await page.getByRole("textbox").first().focus();
  await page.keyboard.type("48");
  await others(page).press("Enter");
  await expect(title(page)).toHaveText("Choose another way");
  await expect(title(page)).toBeFocused();
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  if ((await focused.textContent()) === "Not you?") await page.keyboard.press("Tab");
  await expect(focused).toHaveText("Passkey");
  await button(page, "Recovery code").press("Enter");
  await expect(title(page)).toHaveText("Enter a recovery code");
  await expect(title(page)).toBeFocused();
  await others(page).press("Enter");
  await button(page, "Go back").press("Enter");
  await expect(title(page)).toHaveText("Enter a recovery code");
});

test("shows a number to pick on the other device, and says it once", { tag: "@engines" }, async ({
  page,
}) => {
  await page.clock.install();
  await openPiece(page, show);
  await others(page).click();
  const heard = await listen(page);
  await button(page, "A tap on another device").click();
  await page.clock.runFor(1000);
  await expect(page.getByText("47", { exact: true })).toBeVisible();
  await expect.poll(heard).toEqual(["47 Pick this number on Ada’s phone."]);
  await expect(button(page, "Ask Ada’s phone")).toHaveAttribute("aria-busy", "true");
  await page.clock.runFor(7000);
  await expect(page.getByText("This is a sample")).toBeVisible();
  await expect(page.getByText("47", { exact: true })).toHaveCount(0);
  await button(page, "Ask Ada’s phone").click();
  await page.clock.runFor(8000);
  await expect(page.getByText("Somebody said no there.")).toBeVisible();
  await expect(others(page)).toBeInViewport();
});

test("takes a recovery code in small letters with its dash, and tells how many are left", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await others(page).click();
  await button(page, "Recovery code").click();
  const field = page.getByRole("textbox", { name: "Recovery code" });
  await field.fill("last-one");
  await field.press("Enter");
  await expect(title(page)).toHaveText("You are in");
  await expect(title(page)).toBeFocused();
  await expect(page.getByText("That was your last recovery code.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Make new codes" })).toBeVisible();
});

test("has rows as high as a thumb on a small phone, and nothing that stands out of it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPiece(page, show);
  await others(page).click();
  const rows = await page
    .getByRole("listitem")
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().height));
  expect(rows).toHaveLength(4);
  for (const height of rows) expect(height).toBeGreaterThanOrEqual(56);
  // Anywhere in the row, and not only on its words.
  const row = await page.getByRole("listitem").last().boundingBox();
  if (!row) throw new Error("The row isn't drawn.");
  await page.mouse.click(row.x + row.width - 4, row.y + 4);
  await expect(title(page)).toHaveText("Enter a recovery code");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("without scripts: says so in place of the ways", async ({ browser, page }) => {
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  await expect(still.getByText(/needs JavaScript/)).toBeVisible();
  await expect(button(still, "Go on")).toBeHidden();
  await still.context().close();
});
