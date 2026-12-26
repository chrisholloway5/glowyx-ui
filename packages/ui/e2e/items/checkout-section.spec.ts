import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/checkout-section.fixture");
const title = (page: Page, name: RegExp) => page.getByRole("heading", { name });
const folding = (page: Page) =>
  page.evaluate(() => document.getAnimations().filter((one) => one.playState === "running").length);

test("the first step is open from the first frame, and nothing below it moves", {
  tag: "@engines",
}, async ({ page }) => {
  // Where the second step stands in each frame, from before there is one.
  await page.evaluate(() => {
    const places: number[] = [];
    Object.assign(window, { places });
    const look = () => {
      const second = document.querySelector("[data-step=delivery]");
      if (second) places.push(second.getBoundingClientRect().top);
      requestAnimationFrame(look);
    };
    look();
  });
  await openPage(page);
  const places = () => page.evaluate(() => (window as unknown as { places: number[] }).places);
  await expect.poll(async () => (await places()).length).toBeGreaterThan(20);
  const seen = await places();
  expect(Math.min(...seen)).toBeGreaterThan(1200);
  // Less than one: in its first frame the height of the step above is a whole number.
  expect(Math.max(...seen) - Math.min(...seen)).toBeLessThan(1);
});

test("a step that comes late throws nothing below it further down than it ends", {
  tag: "@engines",
}, async ({ page }) => {
  await page.evaluate(() => Object.assign(window, { late: true }));
  await openPage(page);
  await expect(title(page, /Delivery/)).toBeVisible();
  await expect(title(page, /Contact/)).toHaveCount(0);
  // Where the last step stands in each frame, from the press on.
  const places = await page.evaluate(async () => {
    const places: number[] = [];
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    const place = () =>
      (document.querySelector("[data-step=payment]")?.getBoundingClientRect().top ?? 0) + scrollY;
    await frame();
    document.querySelector<HTMLElement>("main button")?.click();
    const start = performance.now();
    while (performance.now() - start < 600) {
      await frame();
      places.push(place());
    }
    return places;
  });
  await expect(title(page, /Contact/)).toBeVisible();
  expect(places.length).toBeGreaterThan(5);
  // While one step folds and the other opens, their heights are no whole numbers.
  expect(Math.max(...places) - (places.at(-1) ?? 0)).toBeLessThan(2);
});

test("the next title takes the focus and stands below the header", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  await page.getByLabel("Contact field").fill("Ada");
  await page.getByRole("button", { name: "Go on from Contact" }).click();
  const delivery = title(page, /Delivery/);
  await expect(delivery).toBeFocused();
  // The step above has been folded from more than the window's height to two lines.
  await expect.poll(() => folding(page)).toBe(0);
  await expect
    .poll(() => delivery.evaluate((heading) => heading.getBoundingClientRect().top))
    .toBeGreaterThanOrEqual(60);
  await expect(delivery).toBeInViewport({ ratio: 1 });
});

test("Tab goes by what is folded or waits", async ({ page }) => {
  await openPage(page);
  await page.getByLabel("Contact field").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Go on from Contact" })).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.closest("section"))).toBeNull();
});

test("Enter in a field that is empty shows its error, and goes on when it is filled", async ({
  page,
}) => {
  await openPage(page);
  const field = page.getByLabel("Contact field");
  await field.press("Enter");
  await expect(page.locator("[data-slot=field-error]")).toBeVisible();
  await expect(field).toBeFocused();
  await field.fill("Ada");
  await field.press("Enter");
  await expect(title(page, /Delivery/)).toBeFocused();
  await page.getByRole("button", { name: "Change Contact" }).click();
  await expect(title(page, /Contact/)).toBeFocused();
  await expect(field).toHaveValue("Ada");
});
