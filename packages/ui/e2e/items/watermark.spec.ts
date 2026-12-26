import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("watermark");
const marks = "[data-slot=watermark-marks]";

test("goes on to the end of content that scrolls, and lets presses through", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Scrolling");
  const accept = page.getByRole("button", { name: "Accept" });
  await accept.evaluate((button) => {
    button.addEventListener("click", () => button.setAttribute("data-pressed", ""));
  });
  await accept.scrollIntoViewIfNeeded();
  const covered = await page.locator(marks).boundingBox();
  const end = await accept.boundingBox();
  if (!covered || !end) throw new Error("The marks or the button aren't drawn");
  expect(covered.y).toBeLessThan(0);
  expect(covered.y + covered.height).toBeGreaterThanOrEqual(end.y + end.height);
  await page.mouse.click(end.x + end.width / 2, end.y + end.height / 2);
  await expect(accept).toHaveAttribute("data-pressed", "");
});

test("is on paper when it is only for paper, in black from dark mode too", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Paper", { dark: true });
  await expect(page.locator(marks)).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(marks)).toBeVisible();
  await expect(page.locator(marks)).toHaveCSS("color", "rgb(0, 0, 0)");
});

test("marks never touch, also in a wide font", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Wide");
  await page.locator("body").evaluate((body) => {
    body.style.fontFamily = "monospace";
  });
  // The gap is two letters of 14px, of which the letters' own space takes a little.
  await expect
    .poll(() =>
      page.locator(marks).evaluate((svg) => {
        const tile = (svg.querySelector("pattern") as SVGPatternElement).width.baseVal.value;
        const lines = [...svg.querySelectorAll("text")].map((text) => text.getComputedTextLength());
        return tile - Math.max(...lines);
      }),
    )
    .toBeGreaterThan(20);
});
