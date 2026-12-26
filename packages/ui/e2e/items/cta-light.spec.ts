import { expect, type Page, test } from "@playwright/test";
import { leastContrast } from "./least-contrast.js";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "cta-light", show: "block" }, { props });

/** How many of the light's animations run. */
const running = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((one) => {
        const target = (one.effect as KeyframeEffect | null)?.target;
        return one.playState === "running" && target?.closest("[data-slot=backdrop-layer]");
      }).length,
  );

test("its words are readable wherever the light is", async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const seconds of [0, 5, 10, 17]) {
      await open(page);
      await expect.poll(() => running(page)).toBeGreaterThan(0);
      // A picture of the page puts an animation back to its beginning, so its place is written down.
      await page.evaluate((time) => {
        for (const one of document.getAnimations()) {
          one.pause();
          one.currentTime = time * 1000;
          one.commitStyles();
          one.cancel();
        }
      }, seconds);
      const words = [page.getByText("Open workshop"), page.getByRole("heading")];
      for (const one of words) {
        expect(await leastContrast(page, one), `${width} px, ${seconds} s`).toBeGreaterThan(4.5);
      }
    }
  }
});

test("the light stops by its button, and while nobody can see it", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  await expect.poll(() => running(page)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Stop the moving light" }).click();
  await expect.poll(() => running(page)).toBe(0);
  await page.getByRole("button", { name: "Let the light move again" }).click();
  await expect.poll(() => running(page)).toBeGreaterThan(0);
  await page.evaluate(() => {
    document.body.style.paddingBottom = "300vh";
    window.scrollTo({ top: 2000, behavior: "instant" });
  });
  await expect.poll(() => running(page)).toBe(0);
});

test("with reduced motion the light stands, and there is no button", { tag }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect(page.getByRole("link", { name: "Say that you are coming" })).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(0);
  expect(await running(page)).toBe(0);
});

test("it is dark by day and by night, and nothing around it is", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const ground = (selector: string) =>
    page.locator(selector).evaluate((one) => getComputedStyle(one).backgroundColor);
  const panel = await ground("[data-slot=section-panel]");
  await openPiece(page, { id: "cta-light", show: "block" }, { mode: "dark" });
  expect(await ground("[data-slot=section-panel]")).toBe(panel);
});
