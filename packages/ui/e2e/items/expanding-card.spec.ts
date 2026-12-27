import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("expanding-card");

const card = (page: Page) => page.locator("[data-slot=expanding-card-preview]");
const view = (page: Page) => page.locator("[data-slot=expanding-card-content]");
const press = (page: Page) => page.getByRole("button", { name: "Story" }).click();

interface Frame {
  surface: { x: number; y: number; width: number; height: number };
  /** Width by height of the picture's own box, and how it is fitted. */
  fit: string;
  /** Scales of anything in the view. */
  scaled: boolean;
  scrolls: boolean;
}

/** Notes every frame from now on, until the page is asked for them. */
const film = (page: Page) =>
  page.evaluate(() => {
    const frames: Frame[] = [];
    Object.assign(window, { frames });
    const look = () => {
      const popup = document.querySelector("[data-slot=expanding-card-content]");
      const surface = popup?.firstElementChild;
      if (popup && surface) {
        // From its very beginning: on a slow computer the first picture comes when most of the way is done.
        if (frames.length === 0) for (const each of document.getAnimations()) each.currentTime = 0;
        const { x, y, width, height } = surface.getBoundingClientRect();
        const all = [popup, ...popup.querySelectorAll("*")].map((el) => getComputedStyle(el));
        const room = popup.parentElement as HTMLElement;
        const image = popup.querySelector("[data-expanding-card-name] img");
        frames.push({
          surface: { x, y, width, height },
          fit: image ? getComputedStyle(image).objectFit : "",
          scaled: all.some(({ scale, transform }) => scale !== "none" || transform !== "none"),
          scrolls: room.scrollHeight > room.clientHeight || room.scrollWidth > room.clientWidth,
        });
      }
      requestAnimationFrame(look);
    };
    look();
  });
const filmed = (page: Page) =>
  page.evaluate(() => (window as unknown as { frames: Frame[] }).frames);
const still = (page: Page) =>
  expect
    .poll(() => page.evaluate(() => document.getAnimations().length), { timeout: 10_000 })
    .toBe(0);

test("grows from the card's place, scales nothing, and leaves the page where it is", async ({
  page,
}) => {
  await open(page, "Plain");
  const before = await card(page).boundingBox();
  await film(page);
  await press(page);
  await still(page);
  const frames = await filmed(page);
  const [first, last] = [frames[0], frames.at(-1)];
  expect(Math.abs((first?.surface.x ?? 0) - (before?.x ?? 999))).toBeLessThan(120);
  expect(Math.abs((first?.surface.width ?? 0) - 222)).toBeLessThan(120);
  expect(last?.surface.width).toBe((await view(page).boundingBox())?.width);
  expect(frames.length).toBeGreaterThan(5);
  expect(frames.filter(({ scaled, scrolls }) => scaled || scrolls)).toEqual([]);
  expect(new Set(frames.map(({ fit }) => fit))).toEqual(new Set(["cover"]));
  expect(await card(page).boundingBox()).toEqual(before);
  await expect(card(page)).toHaveCSS("opacity", "0");
  // Everything that flew is back in its place.
  await expect(view(page).locator("[style*=fixed]")).toHaveCount(0);
});

test("flies home to where the card is now, and the focus with it", async ({ page }) => {
  await open(page, "Plain");
  await press(page);
  await still(page);
  await page.evaluate(() => window.scrollTo(0, 40));
  const now = await card(page).boundingBox();
  await film(page);
  await page.keyboard.press("Escape");
  await expect(view(page)).toHaveCount(0);
  const last = (await filmed(page)).at(-1)?.surface;
  expect(Math.abs((last?.y ?? 0) - (now?.y ?? 999))).toBeLessThan(12);
  expect(Math.abs((last?.x ?? 0) - (now?.x ?? 999))).toBeLessThan(12);
  await expect(card(page)).toHaveCSS("opacity", "1");
  await expect(page.getByRole("button", { name: "Story" })).toBeFocused();
});

test("leaves the focus where the page has put it meanwhile", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "LeadsOn");
  await press(page);
  await page.getByRole("button", { name: "Write to us" }).click();
  await expect(view(page)).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Message" })).toBeFocused();
});

test("Escape in mid-flight turns it round where it is", async ({ page }) => {
  await open(page, "Plain");
  await film(page);
  await press(page);
  await expect.poll(async () => (await filmed(page)).length).toBeGreaterThan(3);
  await page.keyboard.press("Escape");
  await expect(view(page)).toHaveCount(0);
  const widths = (await filmed(page)).map(({ surface }) => surface.width);
  const top = Math.max(...widths);
  const after = widths.slice(widths.indexOf(top));
  // No jump to the end before it goes back.
  expect(after.every((width, i) => i === 0 || width <= (after[i - 1] ?? 0) + 1)).toBe(true);
  await expect(card(page)).toHaveCSS("opacity", "1");
});

test("a double press opens it once", async ({ page }) => {
  await open(page, "Plain");
  const { x, y } = (await card(page).boundingBox()) ?? { x: 0, y: 0 };
  await page.mouse.dblclick(x + 10, y + 10);
  await still(page);
  await expect(view(page)).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(view(page)).toHaveCount(0);
});

test("fades when its card has left the page", async ({ page }) => {
  await open(page, "Filtered");
  await press(page);
  await still(page);
  await page.getByRole("button", { name: "Archive" }).click();
  await expect(card(page)).toHaveCount(0);
  const wide = (await view(page).boundingBox())?.width ?? 0;
  await film(page);
  await page.keyboard.press("Escape");
  await expect(view(page)).toHaveCount(0);
  const frames = await filmed(page);
  expect(Math.min(...frames.map(({ surface }) => surface.width))).toBeGreaterThan(wide * 0.96);
});

test("stands there without a flight when it is open from the start", async ({ page }) => {
  await open(page, "Arrived");
  await expect(view(page)).toBeVisible();
  const names = await view(page).evaluate((el) => el.getAnimations({ subtree: true }).length);
  expect(names).toBe(0);
});

test("a card that can't be opened doesn't look as if it could", async ({ page }) => {
  await open(page, "Disabled");
  await expect(page.getByRole("button", { name: "Story" })).toHaveCSS("cursor", "not-allowed");
  const shadow = await card(page).evaluate((el) => getComputedStyle(el).boxShadow);
  await card(page).hover();
  await page.waitForTimeout(250);
  await expect(card(page)).toHaveCSS("box-shadow", shadow);
});

test("only fades with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Plain");
  await film(page);
  await press(page);
  await still(page);
  const widths = (await filmed(page)).map(({ surface }) => Math.round(surface.width));
  expect(new Set(widths).size).toBe(1);
  await expect(card(page)).toHaveCSS("opacity", "1");
});

test("fills a phone, and its close button stays while it scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, "Long");
  await press(page);
  await still(page);
  const box = await view(page).boundingBox();
  expect([box?.x, box?.width]).toEqual([0, 360]);
  await page.locator("[data-slot=expanding-card-viewport]").evaluate((el) => el.scrollTo(0, 900));
  await expect(page.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
});
