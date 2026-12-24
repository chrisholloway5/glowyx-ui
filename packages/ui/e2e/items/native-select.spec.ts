import { expect, type Locator, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";

const openPage = fixture("../items/native-select.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It isn't drawn");
  return found;
};

test("it stands beside a Select as its twin", { tag: "@engines" }, async ({ page }) => {
  await openPage(page);
  const native = page.locator("[data-slot=native-select]");
  const drawn = page.getByLabel("Drawn");
  const [one, two] = [await box(native), await box(drawn)];
  expect([one.width, one.height]).toEqual([two.width, two.height]);
  const arrow = (locator: Locator) => box(locator.locator("svg"));
  const [mine, its] = [await arrow(native), await arrow(drawn)];
  expect(mine.x - one.x).toBeCloseTo(its.x - two.x, 0);
  expect(mine.width).toBe(its.width);
});

test("the placeholder is muted until something is chosen, and a long option ends before the arrow", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const select = page.getByLabel("Native");
  await expect(select).toHaveCSS("color", await computedColor(page, "var(--muted-foreground)"));
  await select.selectOption("long");
  await expect(select).toHaveCSS("color", await computedColor(page, "var(--foreground)"));
  const text = await select.evaluate((element) => {
    const { right } = element.getBoundingClientRect();
    return right - Number.parseFloat(getComputedStyle(element).paddingRight);
  });
  expect(text).toBeLessThanOrEqual((await box(page.locator("[data-slot=native-select] svg"))).x);
  // The arrow lets a press through.
  await expect(page.locator("[data-slot=native-select] svg")).toHaveCSS("pointer-events", "none");
});

test("the browser draws its list dark on a dark page", async ({ page }) => {
  await openPage(page, { dark: true });
  await expect(page.getByLabel("Native")).toHaveCSS("color-scheme", "dark");
});
