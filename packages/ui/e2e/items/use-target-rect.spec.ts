import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-target-rect.fixture");
const tag = "@engines";

const frame = (page: Page) => page.getByTestId("frame").boundingBox();
const box = (page: Page, selector: string) => page.locator(selector).boundingBox();
const show = (page: Page, name: string) => page.getByRole("button", { name }).click();

/** Waits until the frame lies on the element, to half a pixel, and expects no part of it to be cut. */
async function expectOn(page: Page, selector: string): Promise<void> {
  await expect
    .poll(async () => {
      const [ours, theirs] = [await frame(page), await box(page, selector)];
      if (!ours || !theirs) return "nothing there";
      return (["x", "y", "width", "height"] as const).filter(
        (side) => Math.abs(ours[side] - theirs[side]) > 0.5,
      );
    })
    .toEqual([]);
}

/** Adds a rule without touching the document, as CSS-in-JS does: no mutation tells of it. */
const addRule = (page: Page, rule: string) =>
  page.evaluate((rule) => void document.styleSheets[0]?.insertRule(rule), rule);

test("follows its target through nested scrollers and the page's own scroll", { tag }, async ({
  page,
}) => {
  await open(page);
  await expectOn(page, "#nested");
  const before = await frame(page);
  await page.locator("#inner").evaluate((el) => el.scrollBy(0, 15));
  await page.locator("#outer").evaluate((el) => el.scrollBy(0, 20));
  await page.evaluate(() => window.scrollBy(0, 10));
  await expectOn(page, "#nested");
  expect((await frame(page))?.y).toBeCloseTo((before?.y ?? 0) - 45, 0);
});

test("shows the visible half, and nothing of a target scrolled out of its box", { tag }, async ({
  page,
}) => {
  await open(page);
  await expectOn(page, "#nested");
  // 40 px above it in the box, so that 70 leave the lower half.
  await page.locator("#inner").evaluate((el) => el.scrollTo(0, 70));
  await expect.poll(async () => (await frame(page))?.height).toBeCloseTo(30, 0);
  expect((await frame(page))?.y).toBeCloseTo((await box(page, "#inner"))?.y ?? 0, 0);
  await page.locator("#inner").evaluate((el) => el.scrollTo(0, 300));
  await expect(page.getByTestId("frame")).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText("found");
  await page.locator("#inner").evaluate((el) => el.scrollTo(0, 0));
  await expectOn(page, "#nested");
});

test("notices moves that nothing announces", { tag }, async ({ page }) => {
  await open(page);
  await expectOn(page, "#nested");
  // Long enough for the measuring to have come to rest.
  await page.waitForTimeout(400);
  await addRule(page, "#above { height: 33px !important }");
  await expectOn(page, "#nested");
  await page.waitForTimeout(400);
  await addRule(page, "#nested { transition: translate 400ms ease-in; translate: 60px 15px }");
  await page.waitForTimeout(700);
  await expectOn(page, "#nested");
  await page.waitForTimeout(400);
  await addRule(page, "#nested { width: 80px !important }");
  await expectOn(page, "#nested");
});

test("cuts at the inside of a scaled box, and not at one that doesn't hold the target", {
  tag,
}, async ({ page }) => {
  await open(page);
  await show(page, "scaled");
  await expect.poll(async () => (await frame(page))?.width).toBeCloseTo(100, 0);
  expect((await frame(page))?.height).toBeCloseTo(50, 0);
  expect((await frame(page))?.x).toBeCloseTo(((await box(page, "#outer"))?.x ?? 0) + 5, 0);
  await show(page, "fixed");
  await expectOn(page, "#fixed");
});

test("waits for what a closed section holds", { tag }, async ({ page }) => {
  await open(page);
  await show(page, "details");
  await expect(page.getByRole("status")).toHaveText("waiting");
  await page.locator("summary").click();
  await expectOn(page, "#details");
  await page.locator("summary").click();
  await expect(page.getByRole("status")).toHaveText("waiting");
  await expect(page.getByTestId("frame")).toHaveCount(0);
});

test("follows a target in a shadow root", { tag }, async ({ page }) => {
  await open(page);
  await show(page, "shadow");
  await expectOn(page, "[data-target]");
  await page.waitForTimeout(400);
  await page.locator("#box").evaluate((el) => el.scrollBy(0, 20));
  await expectOn(page, "[data-target]");
  await page.locator("[data-target]").evaluate((el) => el.remove());
  await expect(page.getByRole("status")).toHaveText("waiting");
});

test("asks for no frames while nothing moves", { tag }, async ({ page }) => {
  await open(page);
  await expectOn(page, "#nested");
  await page.waitForTimeout(500);
  const asked = await page.evaluate(async () => {
    let count = 0;
    const ask = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback) => {
      count += 1;
      return ask.call(window, callback);
    };
    await new Promise((resolve) => setTimeout(resolve, 500));
    return count;
  });
  expect(asked).toBe(0);
});
