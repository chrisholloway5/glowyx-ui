import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/plan-parts.fixture", "body{margin:0}");

for (const width of [320, 1280]) {
  test(`nothing moves when the period changes, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const section = page.getByTestId("switch");
    const places = () =>
      section
        .getByRole("link")
        .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().top));
    const before = await places();
    expect(before).toHaveLength(2);

    await section.getByRole("radio", { name: "Yearly" }).click();
    // $19.17 is a good deal wider than $24.
    await expect(section.getByTestId("studio")).toContainText("Billed $230 per person once a year");
    await expect(section.getByTestId("studio")).toContainText("$19.17");
    expect(await places()).toEqual(before);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  });
}
