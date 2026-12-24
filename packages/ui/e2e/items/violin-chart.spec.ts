import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/violin-chart.fixture");

test("a narrow group loses its points first, and then its box", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 1200 });
  await open(page);
  for (const [name, points, box] of [
    ["Few", true, true],
    ["Some", false, true],
    ["Many", false, false],
  ] as const) {
    const chart = page.getByRole("figure", { name });
    const part = (slot: string) => chart.locator(`[data-slot=violin-chart-${slot}]`).first();
    await expect(part("shape")).toBeVisible();
    await expect(part("points")).toBeVisible({ visible: points });
    await expect(part("box")).toBeVisible({ visible: box });
    // The line stands in for the box. It has no height, so it is its display that tells.
    await expect(part("median-narrow")).toHaveCSS("display", box ? "none" : "inline");
  }
});

test("the tooltip of a narrow chart breaks between words", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 1200 });
  await open(page);
  const chart = page.getByRole("figure", { name: "Halves" });
  await chart.getByRole("slider").focus();
  const labels = chart.locator("[data-slot=chart-tooltip-label]");
  await expect(labels.first()).toBeVisible();
  const broken = await labels.evaluateAll((all) =>
    all.flatMap((label) => {
      const text = label.firstChild as Text;
      return Array.from(text.data.matchAll(/\S+/g)).flatMap(({ 0: word, index }) => {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + word.length);
        return range.getClientRects().length > 1 ? [word] : [];
      });
    }),
  );
  expect(broken).toEqual([]);
});
