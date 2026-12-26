import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const marks = "[data-slot=watermark-marks]";

test("goes on to the end of content that scrolls, and lets presses through", async ({ page }) => {
  await openPiece(page, { id: "watermark", show: "watermark-scrolling" });
  const last = page.getByText("The next meeting is on 9 February");
  await last.scrollIntoViewIfNeeded();
  const covered = await page.locator(marks).boundingBox();
  const end = await last.boundingBox();
  expect(covered && covered.y + covered.height).toBeGreaterThanOrEqual(
    (end?.y ?? 0) + (end?.height ?? 0),
  );
  // What is pressed there is the text, not the marks over it.
  await last.click({ trial: true });
});

test("is on paper when it is only for paper", async ({ page }) => {
  await openPiece(page, { id: "watermark", show: "watermark-print" });
  await expect(page.locator(marks)).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(marks)).toBeVisible();
});

test("words never touch, whatever the font", async ({ page }) => {
  await openPiece(page, { id: "watermark", show: "watermark-person" });
  const room = () =>
    page.locator(marks).evaluate((svg) => {
      const text = svg.querySelector("text") as SVGTextElement;
      const tile = (svg.querySelector("pattern") as SVGPatternElement).width.baseVal.value;
      return tile - text.getComputedTextLength();
    });
  expect(await room()).toBeGreaterThan(14);
});
