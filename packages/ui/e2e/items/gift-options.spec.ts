import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/gift-options.fixture");

test("a wrapping that is sold out shows no empty mark on its picture", async ({ page }) => {
  await open(page);
  await page.getByRole("switch", { name: "This is a gift" }).click();
  await expect(page.getByRole("radio", { name: "Box" })).toHaveCSS("opacity", "0");
});

test("works by keyboard alone, and what is closed can't be reached", async ({ page }) => {
  await open(page);
  const after = page.locator("#after");
  const top = async () => (await after.boundingBox())?.y ?? 0;
  const closed = await top();
  await page.keyboard.press("Tab");
  const gift = page.getByRole("switch", { name: "This is a gift" });
  await expect(gift).toBeFocused();
  await page.keyboard.press("Space");
  await expect(gift).toBeFocused();
  await expect.poll(top).toBeGreaterThan(closed + 200);

  await page.keyboard.press("Tab");
  await expect(page.getByRole("switch", { name: "Send no prices along" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: "No wrapping" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Paper €2.00" })).toBeChecked();
  await page.keyboard.press("Tab");
  await page.keyboard.type("Ada");
  await expect(page.getByLabel("To", { exact: true })).toHaveValue("Ada");

  await page.getByRole("button", { name: "Thank you!" }).press("Enter");
  await expect(page.getByLabel("Message", { exact: true })).toBeFocused();

  await gift.press("Space");
  await expect.poll(top).toBe(closed);
  await expect(page.getByRole("textbox")).toHaveCount(0);
});
