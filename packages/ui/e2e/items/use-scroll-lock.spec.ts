import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { needs, wideScrollbars } from "./engines.js";
import { fingersOn } from "./fingers.js";

const open = fixture("../items/use-scroll-lock.fixture", `body{margin:0}${wideScrollbars}`);

// Scrollbars that take up room, which the tests' browser hides by itself.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] }, hasTouch: true });

const set = (page: Page, what: Partial<Parameters<Window["set"]>[0]>) =>
  page.evaluate((what) => window.set(what), what);
const place = (page: Page) => page.evaluate(() => scrollY);
/** Where the last word of the header ends: it moves when the scrollbar's room is gone. */
const end = (page: Page) =>
  page.getByTestId("end").evaluate((el) => el.getBoundingClientRect().right);

/** Turns the wheel over the page, and says whether that moved it. */
async function moves(page: Page): Promise<boolean> {
  const before = await place(page);
  await page.mouse.move(20, 300);
  await page.mouse.wheel(0, 120);
  // Long enough for a wheel to have moved it: there is no event for "nothing happened".
  await page.waitForTimeout(150);
  return (await place(page)) !== before;
}

test("holds the page where it is, without a step to the side", async ({ page, browserName }) => {
  needs("scrollbars that take room", browserName);
  await open(page);
  await page.evaluate(() => scrollTo(0, 500));
  const before = await end(page);
  expect(before).toBeLessThan(await page.evaluate(() => innerWidth));
  await set(page, { first: true });
  await expect.poll(() => moves(page)).toBe(false);
  expect(await end(page)).toBe(before);
  expect(await place(page)).toBe(500);
  // What sticks goes on sticking.
  expect(await page.getByTestId("header").evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
  await set(page, { first: false });
  await expect.poll(() => moves(page)).toBe(true);
  expect(await end(page)).toBe(before);
});

for (const [first, second] of [
  ["first", "dialog"],
  ["dialog", "first"],
] as const) {
  test(`${first} and then ${second}: free after both orders of closing`, async ({ page }) => {
    await open(page);
    const before = await end(page);
    for (const leaves of [first, second]) {
      const stays = leaves === first ? second : first;
      await set(page, { [first]: true });
      await page.waitForTimeout(50);
      await set(page, { [second]: true });
      await page.waitForTimeout(50);
      expect(await end(page)).toBe(before);
      await set(page, { [leaves]: false });
      await page.waitForTimeout(250);
      expect(await moves(page)).toBe(false);
      expect(await end(page)).toBe(before);
      await set(page, { [stays]: false });
      await expect.poll(() => moves(page)).toBe(true);
      expect(await end(page)).toBe(before);
    }
  });
}

test("holds a body that scrolls by itself inside html", async ({ page }) => {
  await open(page);
  await page.addStyleTag({ content: "html,body{height:100%;overflow:auto}" });
  const place = () => page.evaluate(() => document.body.scrollTop);
  const wheel = async () => {
    await page.mouse.move(20, 300);
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(150);
  };
  await wheel();
  const before = await place();
  expect(before).toBeGreaterThan(0);
  const edge = await end(page);
  await set(page, { first: true });
  await expect(page.getByTestId("panel")).toBeVisible();
  await wheel();
  expect(await place()).toBe(before);
  expect(await end(page)).toBe(edge);
  await set(page, { first: false });
  await wheel();
  expect(await place()).toBeGreaterThan(before);
});

test("gives a short page no strip", async ({ page }) => {
  await open(page);
  await set(page, { long: false });
  const before = await end(page);
  expect(before).toBeCloseTo(await page.evaluate(() => innerWidth), 2);
  await set(page, { first: true });
  await expect(page.getByTestId("panel")).toBeVisible();
  expect(await end(page)).toBe(before);
});

test("a finger scrolls the panel inside and not the page", async ({ page }) => {
  await open(page);
  // As on an iPhone, the one place where touches are held.
  await page.evaluate(() => {
    const { supports } = CSS;
    CSS.supports = (...args: [string, string?]) =>
      args[0] === "-webkit-touch-callout" || supports.apply(CSS, args as [string]);
  });
  await set(page, { first: true });
  const panel = page.getByTestId("panel");
  await expect(panel).toBeVisible();
  const glass = await fingersOn(page);
  const drag = async (x: number, y: number) => {
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", at?: number) =>
      glass(type, at === undefined ? [] : [{ x, y: at }]);
    await touch("touchStart", y);
    for (let moved = 10; moved <= 120; moved += 10) {
      await touch("touchMove", y - moved);
      await page.evaluate(() => new Promise(requestAnimationFrame));
    }
    await touch("touchEnd");
  };
  await drag(300, 250);
  await expect.poll(() => panel.evaluate((el) => el.scrollTop)).toBeGreaterThan(50);
  expect(await place(page)).toBe(0);
  // Outside the panel nothing scrolls, though this browser would let it: the overflow is given back.
  await page.addStyleTag({ content: "@layer{html,body{overflow:visible!important}}" });
  await drag(300, 500);
  expect(await place(page)).toBe(0);
  await set(page, { first: false });
  await drag(300, 500);
  await expect.poll(() => place(page)).toBeGreaterThan(50);
});
