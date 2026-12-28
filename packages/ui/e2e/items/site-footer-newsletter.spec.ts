import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "site-footer-newsletter", show: "block" };

for (const width of [390, 820, 1280]) {
  test(`keeps its height while the address is sent, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPiece(page, show);
    const foot = page.locator("footer");
    const before = await foot.boundingBox();
    await page.getByRole("textbox", { name: "Your email address" }).fill("ines@kelpworth.example");
    await page.keyboard.press("Enter");
    await expect(page.getByText(/Look into your email/)).toBeVisible();
    const after = await foot.boundingBox();
    expect(Math.abs((after?.height ?? 0) - (before?.height ?? 1))).toBeLessThanOrEqual(1);
  });
}

test("the letter stands above the links on a phone, and beside them on a wide page", async ({
  page,
}) => {
  const box = (name: string) => page.getByRole("heading", { name }).boundingBox();
  await page.setViewportSize({ width: 390, height: 900 });
  await openPiece(page, show);
  expect((await box("One letter, on the first Sunday"))?.y ?? 0).toBeLessThan(
    (await box("Read"))?.y ?? 0,
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  const [letter, read] = [await box("One letter, on the first Sunday"), await box("Read")];
  expect((letter?.x ?? 0) + (letter?.width ?? 0)).toBeLessThan(read?.x ?? 0);
});
