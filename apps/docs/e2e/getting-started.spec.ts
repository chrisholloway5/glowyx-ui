import { expect, test } from "@playwright/test";

/** Links at the top of the page, and links to a part further down it. */
for (const width of [320, 1280]) {
  test(`links stop below the site's header, ${width}px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/docs/getting-started/");
    const header = page.locator("header").first();
    const contents = page.getByRole("navigation", { name: "On this page" });
    for (const [link, heading] of [
      [contents.getByRole("link", { name: "Coming from shadcn/ui" }), "Coming from shadcn/ui"],
      [
        page.getByRole("link", { name: "use the prebuilt stylesheet" }),
        "With a Tailwind prefix, or Tailwind CSS v3",
      ],
    ] as const) {
      await link.click();
      const target = page.getByRole("heading", { name: heading, exact: true });
      await expect(target).toBeInViewport({ ratio: 1 });
      const [top, bottom] = await Promise.all([
        target.evaluate((element) => element.getBoundingClientRect().top),
        header.evaluate((element) => element.getBoundingClientRect().bottom),
      ]);
      expect(top).toBeGreaterThanOrEqual(bottom);
    }
  });
}
