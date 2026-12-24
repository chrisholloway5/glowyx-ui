import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("expanding-button");

const boxOf = async (el: Locator) => {
  const box = await el.boundingBox();
  if (!box) throw new Error("No box");
  return box;
};
const width = async (el: Locator) => Math.round((await boxOf(el)).width);

test("opens to the width of its words, and its icon stays where it was", async ({ page }) => {
  await open(page, "Row");
  for (const name of ["Write", "Search"]) {
    const button = page.getByRole("button", { name });
    const icon = button.locator("svg");
    const before = await boxOf(icon);
    expect(await boxOf(button)).toMatchObject({ width: 40, height: 40 });
    await button.hover();
    await expect.poll(() => width(button)).toBeGreaterThan(80);
    await page.waitForTimeout(300);
    expect(await boxOf(icon)).toEqual(before);
    const { words, end } = await button.evaluate((el) => {
      const label = el.querySelector("[data-slot=expanding-button-label]") as HTMLElement;
      const range = document.createRange();
      range.selectNodeContents(label);
      return {
        words: range.getBoundingClientRect().right,
        end: el.getBoundingClientRect().right,
      };
    });
    // All of the words, and the padding of a Button after them.
    expect(end - words).toBeGreaterThan(14);
    expect(end - words).toBeLessThan(19);
    await page.mouse.move(0, 0);
    await expect.poll(() => width(button)).toBe(40);
  }
});

test("grows away from the end of a row with the words before the icon", async ({ page }) => {
  await open(page, "End");
  const button = page.getByRole("button");
  const before = await boxOf(button.locator("svg"));
  await button.hover();
  await expect.poll(() => width(button)).toBeGreaterThan(80);
  await page.waitForTimeout(300);
  expect(await boxOf(button.locator("svg"))).toEqual(before);
});

test("a pointer that passes over a row opens none", async ({ page }) => {
  await open(page, "Row");
  await page.evaluate(() => {
    let widest = 0;
    const look = () => {
      for (const el of document.querySelectorAll("button"))
        widest = Math.max(widest, el.offsetWidth);
      Object.assign(window, { widest });
      requestAnimationFrame(look);
    };
    look();
  });
  const from = await boxOf(page.getByRole("button", { name: "Write" }));
  // In the page, so that the time on each is short however slow the machine is.
  await page.mouse.move(from.x + 5, from.y + 20);
  await page.mouse.move(from.x + 5, from.y + 200);
  await page.waitForTimeout(400);
  const widest = await page.evaluate(() => (window as unknown as { widest: number }).widest);
  expect(widest).toBe(40);
});

test("a click while it opens hits the button", async ({ page }) => {
  await open(page, "Row");
  const { x, y } = await boxOf(page.getByRole("button", { name: "Write" }));
  await page.mouse.move(x + 20, y + 20);
  await page.waitForTimeout(150);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.locator("output")).toHaveText("Write");
});

test("the keyboard's focus opens it, but not one that only `expanded` opens", async ({ page }) => {
  await open(page, "Row");
  await page.keyboard.press("Tab");
  await expect.poll(() => width(page.getByRole("button", { name: "Write" }))).toBeGreaterThan(80);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const last = page.getByRole("button", { name: "Delete" });
  await expect(last).toBeFocused();
  await page.waitForTimeout(300);
  expect(await width(last)).toBe(40);
});

test("moves nothing beside it when it keeps its room", async ({ page }) => {
  await open(page, "Reserved");
  const next = page.locator("b");
  const button = page.getByRole("button");
  const before = await boxOf(next);
  await button.hover();
  await expect.poll(() => width(button)).toBeGreaterThan(150);
  await page.waitForTimeout(300);
  expect(await boxOf(next)).toEqual(before);
  const { x, width: wide } = await boxOf(button);
  // It fills the room, to within a pixel or two.
  expect(Math.abs(before.x - 8 - x - wide)).toBeLessThan(3);
});

test("cuts a very long label, on a phone at its edge", async ({ page }) => {
  await open(page, "Long");
  expect(await width(page.getByRole("button"))).toBeLessThan(390);
  await page.setViewportSize({ width: 320, height: 600 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const label = page.locator("[data-slot=expanding-button-label]");
  expect(await label.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
});

test("opens at once with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Row");
  const button = page.getByRole("button", { name: "Write" });
  const seen = await button.evaluate(async (el) => {
    (el as HTMLElement).focus({ focusVisible: true } as FocusOptions);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    return (el as HTMLElement).offsetWidth;
  });
  expect(seen).toBeGreaterThan(80);
});
