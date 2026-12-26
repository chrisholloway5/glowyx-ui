import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/scroll-row.fixture", "body{margin:0}");
test.use({ viewport: { width: 700, height: 500 }, contextOptions: { reducedMotion: "reduce" } });

const row = (page: Page) => page.getByRole("list");
const next = (page: Page) => page.getByRole("button", { name: "Next Pictures" });
const at = (page: Page) => row(page).evaluate((el) => Math.round(el.scrollLeft));
/** Where an item starts and ends, in px of the window. */
const spot = async (page: Page, item: number) => {
  const box = await page.getByTestId(`item-${item}`).boundingBox();
  return box ? [Math.round(box.x), Math.round(box.x + box.width)] : [];
};

test("the first and the last item line up with the text, and the row runs to the edges", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await spot(page, 1)).toEqual([24, 224]);
  const box = await row(page).boundingBox();
  expect([box?.x, box?.width]).toEqual([0, 700]);
  await row(page).evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
  await expect.poll(() => spot(page, 12)).toEqual([476, 676]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(700);
});

test("next brings the first item that was cut to the start", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  // 652px hold three of 200px with 16 between them.
  await next(page).click();
  await expect.poll(() => spot(page, 4)).toEqual([24, 224]);
  await page.getByRole("button", { name: "Previous Pictures" }).click();
  await expect.poll(() => at(page)).toBe(0);
});

test("at the end the arrow keeps the focus", async ({ page }) => {
  await open(page);
  await next(page).focus();
  for (let press = 0; press < 6; press++) {
    await page.keyboard.press("Enter");
    await page.waitForTimeout(50);
  }
  await expect(next(page)).toHaveAttribute("aria-disabled", "true");
  await expect(next(page)).toBeFocused();
  expect(await spot(page, 12)).toEqual([476, 676]);
});

test("a plain wheel over it moves the page", async ({ page }) => {
  await open(page);
  await page.getByTestId("item-2").hover();
  await page.mouse.wheel(0, 120);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(120);
  expect(await at(page)).toBe(0);
});

test("Tab brings a cut item wholly into sight", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  await open(page);
  // With motion: a smooth scroll is the one that a browser's own scrolling to the focus stops.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await row(page).evaluate((el) => el.scrollTo({ left: 100, behavior: "instant" }));
  const [before, cut] = [3, 4].map((n) => page.getByRole("link", { name: `Picture ${n}` }));
  if (!before || !cut) throw new Error("no pictures");
  await before.focus();
  await page.keyboard.press("Tab");
  // Safari's Tab leaves links out unless people set it otherwise. The key still says who is there.
  if (browserName === "webkit") await cut.focus();
  await expect(cut).toBeFocused();
  await expect
    .poll(async () => {
      const [start = 0, end = 999] = await spot(page, 4);
      return start >= 24 && end <= 676;
    })
    .toBe(true);
});

test("what is in sight stays there when items come in before it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await row(page).evaluate((el) => el.scrollTo({ left: 700, behavior: "instant" }));
  await expect.poll(() => at(page)).toBe(700);
  await page.waitForTimeout(100);
  const before = await spot(page, 5);
  await page.getByRole("button", { name: "Earlier ones" }).click();
  await expect(page.getByTestId("item--1")).toBeAttached();
  await expect.poll(() => spot(page, 5)).toEqual(before);
});

test("from right to left it goes the other way", { tag: "@engines" }, async ({ page }) => {
  await open(page, { dir: "rtl" });
  expect(await spot(page, 1)).toEqual([476, 676]);
  await next(page).click();
  await expect.poll(() => spot(page, 4)).toEqual([476, 676]);
});

test("an arrow with nowhere to go leaves the item below it to the pointer, once that has left it", async ({
  page,
}) => {
  await open(page);
  const under = (x: number, y: number) =>
    page.evaluate(
      ([x = 0, y = 0]) => document.elementFromPoint(x, y)?.closest("a, button")?.id,
      [x, y],
    );
  const back = page.getByRole("button", { name: "Previous Pictures" });
  const box = await next(page).boundingBox();
  const [x, y] = [(box?.x ?? 0) + 14, (box?.y ?? 0) + 20];
  await page.mouse.move(30, y);
  expect(await under(30, y)).not.toBe(await back.getAttribute("id"));
  await page.mouse.move(x, y);
  while (!(await next(page).getAttribute("aria-disabled"))) {
    await page.mouse.click(x, y);
    await page.waitForTimeout(50);
  }
  const id = await next(page).getAttribute("id");
  expect(await under(x, y)).toBe(id);
  await page.mouse.move(300, 400);
  await expect.poll(() => under(x, y)).not.toBe(id);
});
