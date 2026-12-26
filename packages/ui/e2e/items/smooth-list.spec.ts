import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("smooth-list");
testEffectPage("smooth-list", open, { scene: "Sort" });
const everywhere = { tag: "@engines" };

const list = (page: Page) => page.locator("[data-slot=smooth-list]");
const change = (page: Page) => page.getByRole("button", { name: "Change" });
/** Presses Change, and holds everything that begins at this moment of its way, from 0 to 1. */
const changeTo = (page: Page, part: number) =>
  page.evaluate(async (part) => {
    document.querySelector("button")?.click();
    // React renders once this script has let go.
    await new Promise((done) => setTimeout(done));
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = part * 1000;
    }
  }, part);
/** Lets all go on to its end. */
const finish = async (page: Page) => {
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      animation.playbackRate = 100;
      animation.play();
    }
  });
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().length), { timeout: 10_000 })
    .toBe(0);
};
const boxes = (page: Page) =>
  list(page)
    .locator("li")
    .evaluateAll((all) =>
      Object.fromEntries(
        all.map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return [el.textContent, [x, y, width, height].map((side) => Math.round(side))];
        }),
      ),
    );
const opacity = (item: Locator) => item.evaluate((el) => Number(getComputedStyle(el).opacity));

test(
  "a sort begins with the old picture and ends with the new one",
  everywhere,
  async ({ page }) => {
    await open(page, "Sort");
    const old = await boxes(page);
    await changeTo(page, 0);
    expect(await boxes(page)).toEqual(old);
    // The page has the new order already.
    await expect(list(page).locator("li").first()).toHaveText("Lime");
    await finish(page);
    const now = await boxes(page);
    expect(now.Lime).toEqual(old.Oak);
    expect(now.Oak).toEqual(old.Lime);
    await expect(page.locator("output")).toHaveText("1");
  },
);

test("a change in mid-flight goes on from what is seen", everywhere, async ({ page }) => {
  await open(page, "Sort");
  await changeTo(page, 0.3);
  const half = await boxes(page);
  await changeTo(page, 0);
  const next = await boxes(page);
  for (const [name, box] of Object.entries(half)) {
    box.forEach((side, i) => {
      expect(Math.abs(side - (next[name]?.[i] ?? 0)), name).toBeLessThanOrEqual(1);
    });
  }
  await finish(page);
  expect(Object.keys(await boxes(page))).toEqual(["Oak", "Elm", "Ash", "Fir", "Yew", "Lime"]);
});

test(
  "what leaves fades where it was, and the rest closes the gap",
  everywhere,
  async ({ page }) => {
    await open(page, "Filter");
    await list(page).evaluate((el) => el.scrollTo(0, 25));
    const old = await boxes(page);
    await changeTo(page, 0);
    // In its old place to the pixel, whatever its width, its margin and the list's own edge.
    const begin = await boxes(page);
    const scrolled = await list(page).evaluate((el) => el.scrollTop);
    // Two items leave no room to scroll, and all go down together by what that takes away.
    for (const [name, [x, y, width, height] = []] of Object.entries(old)) {
      expect(begin[name], name).toEqual([x, (y ?? 0) + 25 - scrolled, width, height]);
    }
    await expect(page.getByTestId("Elm")).toHaveCSS("position", "absolute");
    await expect(page.getByTestId("Elm")).toHaveCSS("pointer-events", "none");
    await changeTo(page, 0.5);
    await finish(page);
    expect(await list(page).locator("li").count()).toBe(6);
  },
);

test(
  "one that leaves can't be reached, and the page is right at the end",
  everywhere,
  async ({ page }) => {
    await open(page, "Filter");
    await changeTo(page, 0.5);
    expect(await opacity(page.getByTestId("Elm"))).toBeLessThan(0.5);
    await expect(list(page).locator("li:not([inert])")).toHaveCount(2);
    expect(
      await page.getByTestId("Elm").evaluate((el) => {
        el.querySelector("button")?.focus();
        return el.contains(document.activeElement);
      }),
    ).toBe(false);
    await finish(page);
    await expect(list(page).locator("li")).toHaveCount(2);
  },
);

test("one that comes back turns round from what is seen", everywhere, async ({ page }) => {
  await open(page, "Filter");
  await changeTo(page, 0.1);
  const [seen, place] = [await opacity(page.getByTestId("Elm")), (await boxes(page)).Elm ?? []];
  expect(seen).toBeGreaterThan(0);
  await changeTo(page, 0);
  expect(await opacity(page.getByTestId("Elm"))).toBeCloseTo(seen, 2);
  const now = (await boxes(page)).Elm ?? [];
  expect(Math.abs((now[1] ?? 0) - (place[1] ?? 0))).toBeLessThanOrEqual(2);
  await finish(page);
  await expect(page.getByTestId("Elm")).toHaveCSS("position", "relative");
  await expect(page.getByTestId("Elm")).toHaveCSS("opacity", "1");
});

test("grows to its new size", everywhere, async ({ page }) => {
  await open(page, "Size");
  const old = await boxes(page);
  await changeTo(page, 0);
  expect(await boxes(page)).toEqual(old);
  await finish(page);
  expect((await boxes(page)).Oak?.slice(2)).toEqual([300, 90]);
  await expect(page.locator("output")).toHaveText("1");
});

test("the room of the last ones stays until they have faded", everywhere, async ({ page }) => {
  await open(page, "Emptying");
  const after = page.locator("#after");
  const top = (await after.boundingBox())?.y;
  await changeTo(page, 0.5);
  expect((await after.boundingBox())?.y).toBe(top);
  await expect(page.getByText("Nothing here")).toHaveCount(0);
  await finish(page);
  await expect(page.getByText("Nothing here")).toBeVisible();
  await expect(list(page).locator("li")).toHaveCount(1);
  await change(page).click();
  await expect(page.getByText("Nothing here")).toHaveCount(0);
});

test("the page doesn't follow an item that goes to the end", everywhere, async ({ page }) => {
  await open(page, "Long");
  await page.evaluate(() => window.scrollTo(0, 30));
  await changeTo(page, 0);
  await finish(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(30);
  // Of 60 items only those round the window glide.
  await changeTo(page, 0);
  const gliding = await page.evaluate(
    () =>
      new Set(document.getAnimations().map((one) => (one.effect as KeyframeEffect).target)).size,
  );
  expect(gliding).toBeGreaterThan(10);
  expect(gliding).toBeLessThan(61);
});

test(
  "the focus stays on an item that moves, and goes on from one that leaves",
  everywhere,
  async ({ page }) => {
    await open(page, "Sort");
    await page.getByRole("button", { name: "Elm" }).focus();
    await page.evaluate(() => document.querySelector("button")?.click());
    await expect(page.getByRole("button", { name: "Elm" })).toBeFocused();
    await open(page, "Filter");
    await page.getByRole("button", { name: "Elm" }).focus();
    await page.evaluate(() => document.querySelector("button")?.click());
    await expect(page.getByRole("button", { name: "Fir" })).toBeFocused();
    await finish(page);
    await expect(page.getByRole("button", { name: "Fir" })).toBeFocused();
  },
);

test("is there at once with reduced motion", everywhere, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Filter");
  await change(page).click();
  await expect(list(page).locator("li")).toHaveCount(2);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await expect(page.locator("output")).toHaveText("1");
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(
    `the focus goes on from an item that its own menu takes out, motion: ${reducedMotion}`,
    everywhere,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await open(page, "Menus");
      const more = (name: string) => page.getByRole("button", { name: `More on ${name}` });
      for (const [name, next] of [
        ["Elm", "Ash"],
        ["Ash", "Oak"],
      ] as const) {
        await more(name).focus();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("menuitem", { name: "Remove" })).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(more(next)).toBeFocused();
        await expect(more(name)).toHaveCount(0);
        await expect(more(next)).toBeFocused();
      }
    },
  );
}
