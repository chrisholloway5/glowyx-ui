import { expect, type Page, test } from "@playwright/test";
import { listen } from "./heard.js";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "check-inbox", show: "block" };

const again = (page: Page) => page.getByRole("button", { name: "Send again" });
const wrong = (page: Page) => page.getByRole("button", { name: "Wrong address?" });
const field = (page: Page) => page.getByLabel("The right address");

test("mends the address in its place by the keys alone, and says once where the mail went", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show, { props: { email: "ada@exmaple.org" } });
  const heard = await listen(page);
  await wrong(page).press("Enter");
  await expect(field(page)).toBeFocused();
  await field(page).fill("ada@example.org");
  await field(page).press("Enter");
  await expect(field(page)).toBeHidden();
  await expect(wrong(page)).toBeFocused();
  await expect(page.getByText("ada@example.org").first()).toBeVisible();
  await expect(page.getByText("ada@exmaple.org")).toBeHidden();
  expect(await heard()).toHaveLength(1);
});

test("goes on with the wait after a reload", { tag: "@engines" }, async ({ page }) => {
  await openPiece(page, show, { props: { resendId: "m-1", waits: [60] } });
  await expect(again(page)).toHaveAccessibleDescription(/in \d+ seconds/);
  await page.waitForTimeout(2500);
  await page.reload();
  await expect(again(page)).toHaveAccessibleDescription(/in 5[0-8] seconds/);
  const kept = await page.evaluate(() => JSON.stringify({ ...sessionStorage }));
  expect(kept).toContain("m-1");
  expect(kept).not.toContain("ada");
});

test("wraps a long address after the @, and never cuts it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const email = "margarethe.vandenberg@harbour-studio.example";
  await openPiece(page, show, { props: { email } });
  const address = page.getByText(email);
  await expect(address).toBeVisible();
  expect(
    await address.evaluate(
      (element) => element.scrollWidth <= element.clientWidth || element.clientWidth === 0,
    ),
  ).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("without scripts: has the address, and no button that would do nothing", async ({
  browser,
  page,
}) => {
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  await expect(still.getByText("ada@example.com")).toBeVisible();
  await expect(again(still)).toBeHidden();
  await expect(wrong(still)).toBeHidden();
  await still.context().close();
});
