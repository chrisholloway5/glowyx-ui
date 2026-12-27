import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { needs } from "./engines.js";
import { fingersOn } from "./fingers.js";

const open = fixture("../items/use-scroll-lock.fixture", "body{margin:0}");
/** The page draws its scrollbar itself. WebKit gives that one its room, and takes the room away with it. */
const openDrawn = fixture(
  "../items/use-scroll-lock.fixture",
  "body{margin:0}::-webkit-scrollbar{width:15px}",
);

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
  needs("a place kept for a scrollbar", browserName);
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

for (const [what, dir] of [
  ["a scrollbar that the page draws", "ltr"],
  ["one from right to left", "rtl"],
] as const) {
  test(`keeps the room of ${what}`, async ({ page, browserName }) => {
    needs("scrollbars that take room", browserName);
    await openDrawn(page);
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
      document.documentElement.style.paddingRight = "10px";
      scrollTo(0, 500);
    }, dir);
    const sides = () =>
      page.getByTestId("header").evaluate((el) => {
        const { left, right } = el.getBoundingClientRect();
        return [left, right];
      });
    const before = await sides();
    expect((before[1] ?? 0) - (before[0] ?? 0)).toBe((await page.evaluate(() => innerWidth)) - 25);
    await set(page, { first: true });
    await expect.poll(() => moves(page)).toBe(false);
    expect(await sides()).toEqual(before);
    expect(await place(page)).toBe(500);
    await set(page, { first: false });
    await expect.poll(() => moves(page)).toBe(true);
    expect(await sides()).toEqual(before);
    expect(await page.evaluate(() => document.documentElement.getAttribute("style"))).toBe(
      "padding-right: 10px;",
    );
  });
}

for (const [first, second, drawn] of [
  ["first", "dialog", false],
  ["dialog", "first", false],
  ["first", "dialog", true],
  ["dialog", "first", true],
] as const) {
  const name = `${first} and then ${second}${drawn ? " with a drawn scrollbar" : ""}`;
  test(`${name}: free after both orders of closing`, async ({ page }) => {
    await (drawn ? openDrawn : open)(page);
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

for (const dir of ["ltr", "rtl"] as const) {
  test(`keeps the room in a box, ${dir}`, async ({ page, browserName }) => {
    needs("scrollbars that take room", browserName);
    await openDrawn(page, { dir });
    const box = page.getByTestId("box");
    const look = () =>
      box.evaluate((el) => {
        const inside = el.firstElementChild?.getBoundingClientRect();
        return [el.getBoundingClientRect().width, inside?.left, inside?.right];
      });
    const before = await look();
    expect((before[2] ?? 0) - (before[1] ?? 0)).toBe(200 - 2 * 6 - 15);
    await set(page, { box: true });
    await expect(box).toHaveCSS("overflow-y", "hidden");
    expect(await look()).toEqual(before);
    await set(page, { box: false });
    await expect(box).toHaveCSS("overflow-y", "auto");
    expect(await look()).toEqual(before);
    // Where the width is that of the content, a padding would make the whole box wider.
    await box.evaluate((el) => {
      el.style.boxSizing = "content-box";
    });
    const [outside] = await look();
    await set(page, { box: true });
    await expect(box).toHaveCSS("overflow-y", "hidden");
    expect((await look())[0]).toBe(outside);
  });
}

for (const drawn of [false, true]) {
  test(`holds a body that scrolls by itself inside html${drawn ? ", with a drawn scrollbar" : ""}`, async ({
    page,
  }) => {
    await (drawn ? openDrawn : open)(page);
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
}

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
