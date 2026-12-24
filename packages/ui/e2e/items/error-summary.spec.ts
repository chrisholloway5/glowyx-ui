import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/error-summary.fixture", "body{margin:0}");

const summary = (page: Page) => page.locator("[data-slot=error-summary]");
const send = (page: Page) => page.getByRole("button", { name: "Send" });

/** Between the header, which is 64px high, and the bottom of the window. */
async function expectInView(page: Page, locator: Locator) {
  await expect
    .poll(async () => {
      const box = await locator.boundingBox();
      const height = page.viewportSize()?.height ?? 0;
      return Boolean(box && box.y >= 64 && box.y + box.height <= height);
    })
    .toBe(true);
}

test("takes the focus after each submit with errors, clear of the header", async ({ page }) => {
  await open(page);
  await expect(summary(page)).toBeHidden();
  for (let i = 0; i < 2; i++) {
    await send(page).focus();
    await page.keyboard.press("Enter");
    await expect(summary(page)).toBeFocused();
    await expectInView(page, summary(page));
    // Nothing takes the focus away again a moment later.
    await page.waitForTimeout(300);
    await expect(summary(page)).toBeFocused();
  }
  await expect(summary(page).getByRole("link")).toHaveCount(2);
});

test("a link opens the section that hides its field, and goes there", async ({ page }) => {
  await open(page);
  await send(page).click();
  await expect(summary(page)).toBeFocused();
  // Not by Tab, which in Safari goes past links.
  await summary(page).getByRole("link", { name: /Phone/ }).press("Enter");
  const phone = page.getByRole("textbox", { name: "Phone" });
  await expect(phone).toBeFocused();
  await expectInView(page, phone);
  await expect(page.getByRole("button", { name: "In an emergency" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
});

test("takes the focus for what a server says, and lets go of what is changed", async ({ page }) => {
  await open(page);
  const email = page.getByRole("textbox", { name: "Email" });
  await email.fill("ana@example.com");
  await send(page).click();
  await summary(page).getByRole("link", { name: /Phone/ }).click();
  await page.keyboard.type("123");
  await page.keyboard.press("Enter");
  const link = summary(page).getByRole("link", { name: "Email: We know this address already." });
  await expect(link).toBeVisible();
  await expect(summary(page)).toBeFocused();
  await page.waitForTimeout(300);
  await expect(summary(page)).toBeFocused();
  await link.click();
  await expect(email).toBeFocused();
  await page.keyboard.type("x");
  await expect(summary(page)).toBeHidden();
  await expect(email).toBeFocused();
});
