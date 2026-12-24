import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/illustration.fixture");

const names = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .map((animation) => (animation as CSSAnimation).animationName)
      .sort(),
  );

test("fits a narrow parent, keeps its ratio and leaves out details when small", async ({
  page,
}) => {
  await open(page);
  expect(await page.getByTestId("narrow").boundingBox()).toMatchObject({ width: 80, height: 60 });
  await expect(page.getByTestId("narrow").locator("[data-detail]")).toHaveCSS("display", "inline");
  expect(await page.getByTestId("small").boundingBox()).toMatchObject({ width: 96, height: 72 });
  await expect(page.getByTestId("small").locator("[data-detail]")).toHaveCSS("display", "none");
});

test("its marked parts move once, for no longer than 600 ms", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  // Read from the styles: by now the movement may be over.
  const times = await page.getByTestId("moving").evaluate((svg) =>
    ["[data-draw]", "[data-pop]"].map((part) => {
      const style = getComputedStyle(svg.querySelector(part) as Element);
      const seconds = [style.animationDelay, style.animationDuration].map(Number.parseFloat);
      return {
        name: style.animationName,
        ends: seconds.reduce((sum, value) => sum + value),
        count: style.animationIterationCount,
      };
    }),
  );
  expect(times).toEqual([
    { name: "glowyx-illustration-draw", ends: 0.4, count: "1" },
    { name: "glowyx-illustration-pop", ends: 0.55, count: "1" },
  ]);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("stands still", async ({ page }) => {
    await open(page);
    expect(await names(page)).toEqual([]);
  });
});
