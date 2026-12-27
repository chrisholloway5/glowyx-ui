import { expect, type Page, test } from "@playwright/test";
import { test as withClipboard } from "../clipboard.js";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "site-footer-email", show: "block" }, { props });

test("keeps every address in the window, and none smaller than 20 px", { tag }, async ({
  page,
}) => {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const email of [
      `${"abcdefgh".repeat(4)}@${"ijklmnop".repeat(5)}.example`,

      "hello@noor.example",
      `${"n".repeat(12)}@${"lettering-".repeat(2)}x.example`,
    ]) {
      await open(page, { email });
      const link = page.getByRole("link", { name: email });
      await expect(link).toBeVisible();
      const right = await link.evaluate((el) =>
        Math.max(...[...el.getClientRects()].map((line) => line.right)),
      );
      expect(right, `${email} at ${width} px`).toBeLessThanOrEqual(width);
      const size = await link.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
      expect(size, `${email} at ${width} px`).toBeGreaterThanOrEqual(19.9);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  }
});

withClipboard("copies the address as it is, by the button and by hand", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  const email = "good.morning@haddad-lettering-workshop.example";
  await open(page, { email });
  await page.getByRole("button", { name: "Copy the address" }).click();
  await expect(page.locator("[data-slot=copy-button]")).toHaveAttribute("data-copied");
  // What somebody gets who pastes it: no script may read the clipboard in Firefox and Safari.
  await page.evaluate(() => {
    const field = document.body.appendChild(document.createElement("textarea"));
    field.focus();
  });
  await page.keyboard.press("ControlOrMeta+v");
  await expect(page.locator("body > textarea")).toHaveValue(email);
  const selected = await page.getByRole("link", { name: email }).evaluate((link) => {
    getSelection()?.selectAllChildren(link);
    return String(getSelection());
  });
  expect(selected).toBe(email);
});
