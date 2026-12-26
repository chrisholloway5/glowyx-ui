import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "email-confirm", show: "block" };
const change = {
  from: "mi…@lindgrove.example",
  to: "mira.lindgrove-van-der-heijden@harlow-post.example",
};

test("fits a narrow phone with a long address in it, and its button is as wide as the text", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, show, { props: { change } });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const button = await page.getByRole("link", { name: "Confirm this address" }).boundingBox();
  const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
  expect(button?.height).toBeGreaterThanOrEqual(44);
  expect(button?.width).toBeGreaterThan((heading?.width ?? 0) - 4);
});

test("on a phone the button and the code are there without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openPiece(page, show);
  await expect(page.getByRole("link", { name: "Confirm this address" })).toBeInViewport({
    ratio: 1,
  });
  await expect(page.locator("[data-slot=email-code-signs]")).toBeInViewport({ ratio: 1 });
});

test("the code is copied in one piece, though it looks like two", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, show);
  const copied = await page.locator("[data-slot=email-code-signs]").evaluate((code) => {
    const selection = getSelection();
    selection?.selectAllChildren(code);
    return selection?.toString().trim();
  });
  expect(copied).toBe("482915");
});
