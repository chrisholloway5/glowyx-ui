import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const tag = "@engines";
const show = { id: "food-order-tracking", show: "block" };

const status = {
  stage: "riding",
  heardAt: "2026-10-09T19:02:10+01:00",
  at: "2026-10-09T19:23:00+01:00",
  rider: { name: "Ravi", by: "Comes by bicycle", ring: "tel:+351210555019" },
  along: 0.45,
};
const map = (page: Page) => page.getByRole("img", { name: /^Map of the way/ });
const segment = (page: Page) =>
  page.locator("[data-status=current] > [data-slot=delivery-tracker-segment]");
const animation = (page: Page) =>
  segment(page).evaluate((part) => getComputedStyle(part).animationName);

async function open(page: Page, width: number, height: number, props = {}) {
  await page.setViewportSize({ width, height });
  await openPiece(page, show, { props });
}

test("has the time, the bar, the map and the rider on one screen of a phone", { tag }, async ({
  page,
}) => {
  await open(page, 390, 700, { status });
  const time = page.getByRole("heading", { name: "Here at about 19:25" });
  await expect(time).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("list", { name: "Where your order is" })).toBeInViewport();
  await expect(map(page)).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("link", { name: "Ring Ravi" })).toBeInViewport({ ratio: 1 });
  const size = await time.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
  const others = await page
    .getByRole("heading")
    .evaluateAll((all) => all.map((el) => Number.parseFloat(getComputedStyle(el).fontSize)));
  expect(Math.max(...others)).toBe(size);
});

test("shows both ends of the way at every width", { tag }, async ({ page }) => {
  await open(page, 1280, 800, { status });
  for (const width of [220, 320, 390, 700, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const box = await map(page).boundingBox();
    const marks = await map(page)
      .locator("g > circle")
      .evaluateAll((all) =>
        all.map((mark) => {
          const { left, right, top, bottom } = mark.getBoundingClientRect();
          return { left, right, top: top + window.scrollY, bottom: bottom + window.scrollY };
        }),
      );
    expect(marks, `at ${width}`).toHaveLength(3);
    const top = (box?.y ?? 0) + (await page.evaluate(() => window.scrollY));
    for (const mark of marks) {
      expect(mark.left, `at ${width}`).toBeGreaterThanOrEqual(box?.x ?? 0);
      expect(mark.right, `at ${width}`).toBeLessThanOrEqual((box?.x ?? 0) + (box?.width ?? 0));
      expect(mark.top, `at ${width}`).toBeGreaterThanOrEqual(top);
      expect(mark.bottom, `at ${width}`).toBeLessThanOrEqual(top + (box?.height ?? 0));
    }
  }
});

test("breaks long words on the rider's buttons on a narrow phone", { tag }, async ({ page }) => {
  const labels = { ring: "Mit dem Menschen auf dem Fahrrad telefonieren", write: "Schreiben" };
  await open(page, 320, 700, {
    status: { ...status, rider: { ...status.rider, write: "sms:+351210555019" } },
    labels,
  });
  const ring = page.getByRole("link", { name: "Ring Ravi" });
  await expect(ring).toBeVisible();
  const { hidden, right } = await ring.evaluate((link) => ({
    hidden: link.scrollWidth - link.clientWidth,
    right: link.getBoundingClientRect().right,
  }));
  expect(hidden).toBeLessThanOrEqual(0);
  expect(right).toBeLessThanOrEqual(320);
});

test("the present part moves softly, and stands still for whoever wants no motion", {
  tag,
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, 390, 700, { status });
  await expect.poll(() => animation(page)).toBe("pulse");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => animation(page)).toBe("none");
  await expect(page.locator("[aria-current=step]")).toHaveText("On the way, now");
});

test("the bar stands still once nothing has been heard for three minutes", { tag }, async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-10-09T19:03:00+01:00") });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, 390, 700, { status, at: null });
  await expect(page.getByText(/Last heard at/)).toHaveCount(0);
  await expect.poll(() => animation(page)).toBe("pulse");
  await page.clock.runFor(4 * 60_000);
  await expect(page.getByText(/Last heard at 19:02\./)).toBeVisible();
  expect(await animation(page)).toBe("none");
});

test("shows the dishes folded on a phone, and open beside the rest", { tag }, async ({ page }) => {
  await open(page, 390, 700);
  const soup = page.getByText("2 × Lentil soup").filter({ visible: true });
  await expect(soup).toHaveCount(0);
  await page.getByRole("button", { name: /^Your order 5 dishes ?, €38\.20 in all$/ }).click();
  await expect(soup).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(soup).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Your order/ })).toHaveCount(0);
});

test("takes the stars and what is missing by the keys", { tag }, async ({ page }) => {
  await open(page, 390, 800, { status: { ...status, stage: "here" } });
  const food = page.getByRole("radiogroup", { name: "The food" });
  await food.getByRole("radio", { name: "1 star" }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await expect(food.getByRole("radio", { name: "2 stars" })).toBeChecked();
  await page.getByRole("button", { name: "Something is missing" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("group", { name: "What didn’t come?" })).toBeFocused();
  await page.getByRole("checkbox", { name: "Lemonade" }).focus();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Tell the kitchen" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("This is a sample, so nothing was sent.")).toBeFocused();
});

test("can be read without scripts, and says that it stands still", { tag }, async ({
  browser,
  page,
}) => {
  await open(page, 390, 800, { status });
  const plain = await withoutScripts(browser, page);
  await expect(plain.getByRole("heading", { name: "Here at about 19:25" })).toBeVisible();
  await expect(plain.getByText(/Load it again for news/)).toBeVisible();
  await plain.context().close();
});
