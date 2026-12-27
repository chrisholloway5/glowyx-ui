import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const everywhere = { tag: "@engines" };
const { open } = itemPage("enter-exit");
testEffectPage("enter-exit", open, { scene: "Variants" });

const boxes = (page: Page) => page.locator("[data-glowyx-enter-exit]");
const press = (page: Page) => page.getByRole("button", { name: "Switch" }).click();
/** Presses the button and stops all that then moves at a share of its way. */
const pressAndHold = (page: Page, share: number) =>
  page.evaluate(async (share) => {
    (document.querySelector("button") as HTMLElement).click();
    // The boxes move from the press on. On a busy computer the next frame can come after they have arrived.
    for (let turn = 0; turn < 50 && document.getAnimations().length === 0; turn++) await null;
    for (const each of document.getAnimations()) {
      each.pause();
      each.currentTime = Number(each.effect?.getComputedTiming().endTime) * share;
    }
  }, share);
const letGo = (page: Page) =>
  page.evaluate(() => {
    for (const each of document.getAnimations()) each.play();
  });
const look = (box: Locator) =>
  box.evaluate((el) => {
    const { opacity, translate, scale, filter } = getComputedStyle(el);
    const [x = 0, y = 0] = translate === "none" ? [] : translate.split(" ").map(Number.parseFloat);
    return {
      opacity: Number(opacity),
      x,
      y,
      scale: scale === "none" ? 1 : Number.parseFloat(scale),
      blur: Number(/blur\(([\d.]+)px/.exec(filter)?.[1] ?? 0),
    };
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(
    `leaves half the way it comes, each in its own way: ${dir}`,
    everywhere,
    async ({ page }) => {
      await open(page, "Variants", { dir });
      const start = dir === "ltr" ? -1 : 1;
      const ways = {
        fade: {},
        rise: { y: 8 },
        drop: { y: -8 },
        zoom: { scale: 0.96 },
        slide: { x: 8 * start },
        blur: { blur: 6 },
      };
      const still = { opacity: 1, x: 0, y: 0, scale: 1, blur: 0 };
      const near = (from: Partial<typeof still>, share: number) => {
        const goal: typeof still = { ...still, ...from, opacity: 0 };
        return {
          opacity: expect.closeTo(0, 1),
          x: expect.closeTo(goal.x * share, 0),
          y: expect.closeTo(goal.y * share, 0),
          scale: expect.closeTo(1 - (1 - goal.scale) * share, 2),
          blur: expect.closeTo(goal.blur, 0),
        };
      };
      const names = Object.keys(ways) as (keyof typeof ways)[];
      const box = (name: string) => page.locator(`[data-variant=${name}]`);
      for (const name of names) expect(await look(box(name)), name).toEqual(still);

      await pressAndHold(page, 0.999);
      for (const name of names) expect(await look(box(name)), name).toEqual(near(ways[name], 0.5));
      await expect(boxes(page).first()).toHaveText("Here by fade");
      await letGo(page);
      await expect(boxes(page)).toHaveCount(0);
      await expect(page.getByRole("status")).toHaveText("6");

      await pressAndHold(page, 0);
      for (const name of names) expect(await look(box(name)), name).toEqual(near(ways[name], 1));
      await letGo(page);
      await expect.poll(() => look(box("blur"))).toEqual(still);
    },
  );
}

test("turns round from where it is, and stays the same element", everywhere, async ({ page }) => {
  await open(page, "Slow");
  const box = page.locator("[data-variant=rise]");
  await box.evaluate((el) => el.setAttribute("data-mine", ""));
  await press(page);
  await expect.poll(async () => (await look(box)).opacity).toBeLessThan(0.8);
  // Left running: from a transition whose time a script has set, Firefox turns round at another place.
  const [before = 0, after = 0] = await box.evaluate(async (el) => {
    const frame = () => new Promise(requestAnimationFrame);
    const opacity = () => Number(getComputedStyle(el).opacity);
    await frame();
    const before = opacity();
    (document.querySelector("button") as HTMLElement).click();
    await frame();
    return [before, opacity()];
  });
  expect(before).toBeGreaterThan(0.1);
  expect(Math.abs(after - before)).toBeLessThan(0.1);
  await expect.poll(async () => (await look(box)).opacity, { timeout: 10_000 }).toBe(1);
  await expect(box).toHaveAttribute("data-mine", "");
  await expect(page.getByRole("status")).toHaveText("0");
});

test(
  "keeps the element with keepMounted, and brings it back softly",
  everywhere,
  async ({ page }) => {
    await open(page, "Kept");
    await press(page);
    await expect(page.getByRole("status")).toHaveText("6");
    await expect(boxes(page)).toHaveCount(6);
    for (const box of await boxes(page).all()) await expect(box).toBeHidden();
    await pressAndHold(page, 0);
    await expect(boxes(page).first()).toBeVisible();
    expect((await look(boxes(page).first())).opacity).toBeCloseTo(0, 1);
  },
);

test(
  "hands on the focus of the keyboard when its own button closes it",
  everywhere,
  async ({ page }) => {
    await open(page, "Hint");
    await page.getByRole("button", { name: "Before" }).focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Got it" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "After" })).toBeFocused();
    await expect(boxes(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "After" })).toBeFocused();
  },
);

test("goes where nothing is drawn too, and is gone at once", everywhere, async ({ page }) => {
  await open(page, "Undrawn");
  await press(page);
  await expect(boxes(page)).toHaveCount(0, { timeout: 2000 });
});

test("is a short fade in its place with reduced motion", everywhere, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Variants");
  await pressAndHold(page, 0.5);
  for (const box of await boxes(page).all()) {
    const now = await look(box);
    expect(now).toMatchObject({ x: 0, y: 0, scale: 1, blur: 0 });
    expect(now.opacity).toBeLessThan(1);
  }
  const times = await page.evaluate(() =>
    document.getAnimations().map((each) => each.effect?.getComputedTiming().endTime),
  );
  expect(new Set(times)).toEqual(new Set([100]));
});
