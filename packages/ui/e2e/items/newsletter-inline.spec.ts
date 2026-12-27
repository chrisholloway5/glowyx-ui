import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "newsletter-inline", show: "block" };

for (const width of [390, 1280])
  test(`keeps its height through every state at ${width} px`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openPiece(page, show);
    const section = page.getByRole("region", { name: "One letter, on the first Sunday" });
    const height = async () => Math.round((await section.boundingBox())?.height ?? 0);
    const before = await height();
    const send = page.getByRole("button", { name: "Send it to me" });
    await send.click();
    await expect(page.getByText("Enter your email address.")).toBeVisible();
    expect(await height()).toBe(before);

    const field = page.getByRole("textbox", { name: "Your email address" });
    await expect(field).toBeFocused();
    await field.fill("ines@example.com");
    await send.click();
    await expect(page.getByText("This is a sample: nothing was sent.")).toBeVisible();
    expect(await height()).toBe(before);
    await page.getByRole("button", { name: "Change it" }).click();
    await expect(field).toHaveValue("ines@example.com");
    expect(await height()).toBe(before);
  });

for (const look of ["line", "panel", "centered"])
  test(`is never wider than the page as ${look}`, async ({ page }) => {
    await openPiece(page, show, { props: { look } });
    for (const width of [320, 390, 768, 1024, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      const content = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(content, `${width}`).toBeLessThanOrEqual(width);
    }
  });
