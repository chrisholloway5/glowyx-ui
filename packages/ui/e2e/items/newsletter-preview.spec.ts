import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "newsletter-preview", show: "block" };

test("opens the letter from anywhere on its sheet", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const sheet = page.getByRole("article");
  const box = await sheet.boundingBox();
  await page.mouse.click((box?.x ?? 0) + 200, (box?.y ?? 0) + 220);
  await expect(page).toHaveURL(/#letter-41$/);

  await page
    .getByRole("listitem")
    .filter({ hasText: "Smoke" })
    .click({ position: { x: 5, y: 8 } });
  await expect(page).toHaveURL(/#letter-40$/);
});

test("turns the sheet only where there is room, and never past the page", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const turned = () =>
    page.getByRole("article").evaluate((sheet) => getComputedStyle(sheet).rotate !== "none");
  for (const width of [320, 390, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const content = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(content, `${width}`).toBeLessThanOrEqual(width);
    expect(await turned(), `${width}`).toBe(width >= 1024);
  }
});

test("cuts a long letter, and shows a short one whole", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const letter = { number: 1, sent: "2026-09-30", href: "#one", subject: "Hello" };
  const heights: number[] = [];
  for (const paragraphs of [["It is short."], Array(60).fill("Row after row of it. ".repeat(9))]) {
    await openPiece(page, show, { props: { latest: { ...letter, paragraphs } } });
    await expect(page.getByRole("link", { name: "Read number 1 to the end" })).toBeVisible();
    heights.push((await page.getByRole("article").boundingBox())?.height ?? 0);
  }
  expect(heights[0]).toBeLessThan(300);
  expect(heights[1]).toBeLessThan(720);
});
