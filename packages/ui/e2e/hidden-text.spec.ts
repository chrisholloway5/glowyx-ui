import { expect, test } from "@playwright/test";
import { fixture, srOnly } from "./support.js";

const open = fixture("hidden-text", srOnly);

// Narrow enough for Previous to hide its label by itself.
test.use({ viewport: { width: 400, height: 700 } });

for (const name of [
  "accordion-trigger",
  "badge",
  "breadcrumbs-link",
  "button",
  "field-label",
  "label",
  "pagination-link",
  "pagination-previous",
  "toggle",
]) {
  test(`a hidden word in a ${name} stays in the box that scrolls`, async ({ page }) => {
    await open(page);
    const height = await page.getByTestId(name).evaluate((box) => {
      (box as HTMLElement).hidden = false;
      return document.documentElement.scrollHeight;
    });
    const word = page.getByTestId(name).getByText("hidden", { exact: true });
    expect((await word.boundingBox())?.width).toBe(1);
    // Escaped, it would make the page as tall as the 3000px in the box.
    expect(height).toBeLessThan(1000);
  });
}

for (const [name, role] of [
  ["menu", "button"],
  ["combobox", "combobox"],
] as const) {
  test(`a hidden word in a group label of a long ${name} stays in its list`, async ({ page }) => {
    await open(page);
    const opener = page.getByRole(role, { name });
    await opener.focus();
    await page.keyboard.press("ArrowDown");
    const word = page.locator(`[data-slot=${name}-group-label] .sr-only`);
    // While the popup scales up, it holds the word whatever its classes say.
    await expect
      .poll(() => word.evaluate((el) => el.closest("[data-open]")?.getAnimations().length))
      .toBe(0);
    expect((await word.boundingBox())?.width).toBe(1);
    // 60 items take about 1900px. Escaped, the word would make the page that tall.
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(1000);
  });
}
