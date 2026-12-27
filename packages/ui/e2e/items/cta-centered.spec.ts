import { expect, type Page, test } from "@playwright/test";
import { leastContrast } from "./least-contrast.js";
import { openPiece } from "./page.js";

const show = { id: "cta-centered", show: "block" };
const brands =
  "red vermilion orange amber yellow lime green emerald teal cyan sky blue cobalt indigo violet purple magenta rose";

/** The faintest of its texts on the panel. */
async function faintest(page: Page): Promise<number> {
  const texts = [
    page.getByRole("heading"),
    page.locator("[data-slot=section-description]"),
    page.getByRole("link", { name: "See a finished one" }),
    page.getByText("Free for two events a year"),
  ];
  const found: number[] = [];
  for (const text of texts) found.push(await leastContrast(page, text));
  return Math.min(...found);
}

for (const look of ["primary", "inverse", "muted"])
  for (const mode of [undefined, "dark"] as const)
    test(`every text on the ${look} panel can be read, ${mode ?? "light"}`, async ({ page }) => {
      for (const width of [1280, 360]) {
        await page.setViewportSize({ width, height: 700 });
        await openPiece(page, show, { ...(mode && { mode }), props: { look } });
        expect(await faintest(page)).toBeGreaterThanOrEqual(4.5);
      }
    });

for (const mode of [undefined, "dark"] as const)
  test(`the shade on the panel leaves every brand's colour readable, ${mode ?? "light"}`, async ({
    page,
  }) => {
    test.slow(); // Eighteen brands with four texts each.
    await page.setViewportSize({ width: 1280, height: 700 });
    await openPiece(page, show, mode && { mode });
    const faint: string[] = [];
    for (const brand of brands.split(" ")) {
      await page.evaluate((name) => {
        const { classList } = document.documentElement;
        classList.remove(...[...classList].filter((one) => one.startsWith("brand-")));
        classList.add(`brand-${name}`);
      }, brand);
      const found = await faintest(page);
      if (found < 4.5) faint.push(`${brand}: ${found.toFixed(2)}`);
    }
    expect(faint).toEqual([]);
  });

test("in forced colours the panel has an edge", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openPiece(page, show);
  const edge = await page
    .locator("[data-slot=section-panel]")
    .evaluate((panel) => getComputedStyle(panel).borderTopWidth);
  expect(edge).toBe("1px");
});
