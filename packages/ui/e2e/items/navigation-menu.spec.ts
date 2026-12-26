import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("navigation-menu");
test.use({ viewport: { width: 900, height: 600 } });

const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
const word = (page: Page, name: string) => nav(page).getByRole("button", { name, exact: true });
const link = (page: Page, name: string) => page.getByRole("link", { name, exact: true });
const popup = (page: Page) => page.locator("[data-slot=navigation-menu-popup]");
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
/** The box once it no longer moves. */
const boxAtRest = async (part: Locator) => {
  await part.evaluate((el) =>
    Promise.all(
      [...el.getAnimations({ subtree: true }), ...(el.parentElement?.getAnimations() ?? [])].map(
        (animation) => animation.finished.catch(() => undefined),
      ),
    ),
  );
  return boxOf(part);
};
const middle = async (part: Locator) => {
  const { x, y, width, height } = await boxOf(part);
  return [x + width / 2, y + height / 2] as const;
};
/** Whether a press on it would reach it. */
const takesMouse = (part: Locator) =>
  part.evaluate((el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  });
/** As a hand does it. `hover()` would wait for the word to take the mouse, which it does once that is on its way. */
const moveTo = async (page: Page, part: Locator) =>
  page.mouse.move(...(await middle(part)), { steps: 12 });

test("a mouse that rests opens a panel, reaches it past another word, and closes it by leaving", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  await page.mouse.move(600, 400);
  await moveTo(page, word(page, "Guides"));
  await expect(link(page, "Cakes")).toBeVisible();
  await boxAtRest(popup(page));
  // To the end of the panel, which goes over the next word.
  const from = await boxOf(word(page, "Guides"));
  const next = await boxOf(word(page, "Tools"));
  await page.mouse.move(from.right - 4, from.bottom - 6);
  await page.mouse.move(next.x + 12, next.bottom - 3);
  await page.mouse.move(next.x + 30, next.bottom + 20, { steps: 4 });
  await page.waitForTimeout(400);
  await expect(link(page, "Bread")).toBeVisible();
  await expect(link(page, "Bowls")).toBeHidden();
  await page.mouse.move(700, 500, { steps: 6 });
  await expect(link(page, "Bread")).toBeHidden();
  await expect(word(page, "Guides")).toHaveAttribute("aria-expanded", "false");
});

test("one panel follows the mouse from word to word, and a press keeps it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  const button = page.getByRole("button", { name: "In the page" });
  await moveTo(page, word(page, "Guides"));
  await expect(link(page, "Bread")).toBeVisible();
  await moveTo(page, word(page, "Flour"));
  await expect(link(page, "Rye")).toBeVisible();
  await expect(link(page, "Bread")).toBeHidden();
  await page.mouse.down();
  await page.mouse.up();
  await page.mouse.move(700, 550, { steps: 12 });
  await page.waitForTimeout(500);
  await expect(link(page, "Rye")).toBeVisible();
  // The bar and the page take the mouse as before.
  expect(await takesMouse(word(page, "Guides"))).toBe(true);
  expect(await takesMouse(button)).toBe(true);
  await moveTo(page, word(page, "Tools"));
  await expect(link(page, "Bowls")).toBeVisible();
  await page.mouse.move(700, 550, { steps: 12 });
  await expect(link(page, "Bowls")).toBeHidden();
  expect(await takesMouse(word(page, "Guides"))).toBe(true);
  expect(await takesMouse(button)).toBe(true);
});

test("Tab goes through the open panel and on along the bar, and back", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Its Tab passes by links");
  await open(page, "Plain");
  await word(page, "Tools").focus();
  await page.keyboard.press("Enter");
  await expect(link(page, "Bowls")).toBeVisible();
  await expect(word(page, "Tools")).toBeFocused();
  for (const name of ["Bowls", "Ovens", "All tools"]) {
    await page.keyboard.press("Tab");
    await expect(link(page, name)).toBeFocused();
  }
  await page.keyboard.press("Tab");
  await expect(word(page, "Flour")).toBeFocused();
  for (const name of ["All tools", "Ovens", "Bowls"]) {
    await page.keyboard.press("Shift+Tab");
    await expect(link(page, name)).toBeFocused();
  }
  await page.keyboard.press("Shift+Tab");
  await expect(word(page, "Tools")).toBeFocused();
  // Out of the bar, and the panel is gone.
  for (const name of ["Bowls", "Ovens", "All tools"]) {
    await page.keyboard.press("Tab");
    await expect(link(page, name)).toBeFocused();
  }
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(link(page, "Prices")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "In the page" })).toBeFocused();
  await expect(link(page, "Bowls")).toBeHidden();
});

test("the arrow keys go along the bar and through a panel, and Escape gives the focus back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  await word(page, "Guides").focus();
  await page.keyboard.press("ArrowDown");
  await expect(link(page, "Bread")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(link(page, "Bread")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(link(page, "Rolls")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(link(page, "Bread")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(word(page, "Guides")).toBeFocused();
  await expect(link(page, "Bread")).toBeHidden();
  await page.keyboard.press("ArrowRight");
  await expect(word(page, "Tools")).toBeFocused();
  // Escape hasn't taken the next click with it.
  await page.getByRole("button", { name: "In the page" }).click();
  await expect(page.locator("body[data-pressed]")).toBeVisible();
});

test("a link to a place on the page closes the panel and hands the focus over", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await open(page, "Sticky");
  await word(page, "Guides").click();
  await link(page, "Cakes").click();
  await expect(link(page, "Bread")).toBeHidden();
  const heading = page.getByRole("heading", { name: "All about cakes" });
  await expect(heading).toBeInViewport();
  await expect(heading).toBeFocused();
  // WebKit's Tab passes by links.
  if (browserName === "webkit") return;
  await page.keyboard.press("Tab");
  await expect(link(page, "After the cakes")).toBeFocused();
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`a panel begins under its word and keeps 16 px to the window, ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    const start = (box: { x: number; right: number }) => (dir === "ltr" ? box.x : 900 - box.right);
    const end = (box: { x: number; right: number }) => (dir === "ltr" ? 900 - box.right : box.x);
    await open(page, "Plain", { dir });
    await word(page, "Tools").click();
    const panel = await boxAtRest(popup(page));
    const trigger = await boxOf(word(page, "Tools"));
    expect(Math.abs(start(panel) - start(trigger))).toBeLessThanOrEqual(1);
    expect(Math.round(panel.y - trigger.bottom)).toBe(8);
    await open(page, "AtTheEnd", { dir });
    await word(page, "Flour").click();
    // No room on that side, so it ends with its word.
    const turned = await boxAtRest(popup(page));
    expect(end(turned)).toBeGreaterThanOrEqual(16);
    expect(Math.abs(end(turned) - end(await boxOf(word(page, "Flour"))))).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 346, height: 600 });
    const squeezed = await boxAtRest(popup(page));
    expect([squeezed.x, 346 - squeezed.right].map(Math.round)).toEqual([16, 16]);
  });
}

test("a panel with more than fits scrolls, and not the page behind it", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await open(page, "Tall");
  await word(page, "Places").click();
  const panel = await boxAtRest(popup(page));
  expect(Math.round(600 - panel.bottom)).toBe(16);
  await page.mouse.move(...(await middle(popup(page))));
  await page.mouse.wheel(0, 5000);
  await expect(link(page, "Place 40")).toBeInViewport();
  // The WebKit that runs here knows no overscroll-behavior.
  if (browserName !== "webkit") {
    await page.mouse.wheel(0, 5000);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  }
  await word(page, "Places").focus();
  await page.keyboard.press("Tab");
  await expect(link(page, "Place 1")).toBeFocused();
  await expect(link(page, "Place 1")).toBeInViewport();
});

test("in a sticky header the open panel stays with it while the page scrolls", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Sticky");
  await word(page, "Guides").click();
  const before = await boxAtRest(popup(page));
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect.poll(async () => (await boxOf(word(page, "Guides"))).y).toBe(16);
  // Read in the very frame: a panel that follows a moment later trembles.
  const places = await page.evaluate(async () => {
    const seen = new Set<number>();
    const panel = document.querySelector("[data-slot=navigation-menu-popup]");
    for (let y = 410; y < 600; y += 10) {
      window.scrollTo(0, y);
      await new Promise(requestAnimationFrame);
      seen.add(Math.round(panel?.getBoundingClientRect().y ?? -1));
    }
    return [...seen];
  });
  expect(places).toEqual([Math.round(before.y)]);
});

test("what has no room goes under More and comes back, in the middle of a Navbar too", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Many");
  await expect(word(page, "More")).toHaveCount(0);
  const whole = await boxOf(nav(page));
  await page.setViewportSize({ width: 560, height: 600 });
  await expect(word(page, "More")).toBeVisible();
  await expect(word(page, "Offers")).toHaveCount(0);
  const bar = await boxOf(page.getByRole("banner"));
  expect((await boxOf(word(page, "More"))).right).toBeLessThanOrEqual(bar.right);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBe(0);
  await word(page, "More").click();
  await expect(page.getByRole("list", { name: "Offers" }).getByRole("link")).toHaveText([
    "Offers one",
    "Offers two",
  ]);
  await expect(link(page, "Paint")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(word(page, "More")).toBeFocused();
  await page.setViewportSize({ width: 900, height: 600 });
  await expect(word(page, "More")).toHaveCount(0);
  await expect(word(page, "Offers")).toBeVisible();
  expect(Math.round((await boxOf(nav(page))).width)).toBe(Math.round(whole.width));
});

test("a name without a space stays in its panel, and a word that is too long goes under More", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, "Long");
  await word(page, "Names").click();
  const panel = await boxAtRest(popup(page));
  expect(panel.x).toBeGreaterThanOrEqual(16);
  expect(320 - panel.right).toBeGreaterThanOrEqual(16);
  const inside = () =>
    page
      .locator("[data-slot=navigation-menu-content]:visible")
      .evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(await inside()).toBe(0);
  await moveTo(page, word(page, "More"));
  await expect(link(page, "Wheat")).toBeVisible();
  await boxAtRest(popup(page));
  expect(await inside()).toBe(0);
});

test("with a panel of its own the next one is there at once", async ({ page }) => {
  await open(page, "Own");
  await word(page, "Guides").click();
  await boxAtRest(popup(page));
  const seen = await page.evaluate(async () => {
    const words = [
      ...document.querySelectorAll<HTMLElement>("[data-slot=navigation-menu-trigger]"),
    ];
    words.find((word) => word.textContent === "Tools")?.click();
    const frames: string[] = [];
    for (let frame = 0; frame < 8; frame++) {
      await new Promise(requestAnimationFrame);
      const panels = [
        ...document.querySelectorAll(
          "[data-slot=navigation-menu-popup] [data-slot=navigation-menu-content]",
        ),
      ];
      frames.push(
        panels
          .filter((panel) => panel.getClientRects().length > 0)
          .map(
            (panel) =>
              `${panel.querySelector("a")?.textContent} ${getComputedStyle(panel).opacity}`,
          )
          .join(" and "),
      );
    }
    return frames;
  });
  // The first frame may still be the one before.
  expect(new Set(seen.slice(2))).toEqual(new Set(["BowlsOne line about it. 1"]));
});

test("before the page has come to life the links are there, and nobody lands on them", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await open(page, "Plain", { hydrate: "never" });
  await expect(page.locator('a[href="#bread"]')).toHaveCount(1);
  await expect(page.locator('a[href="#bread"]')).toBeHidden();
  // WebKit's Tab passes by links.
  test.skip(browserName === "webkit");
  await word(page, "Flour").focus();
  await page.keyboard.press("Tab");
  await expect(link(page, "Prices")).toBeFocused();
});

for (const width of [320, 900]) {
  test(`nothing jumps when the page comes to life, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    await open(page, "Plain", { hydrate: "never" });
    const before = await boxOf(nav(page));
    const button = await boxOf(page.getByRole("button", { name: "In the page" }));
    await open(page, "Plain");
    await expect(word(page, "More")).toHaveCount(width === 320 ? 1 : 0);
    expect(await boxOf(nav(page))).toEqual(before);
    expect(await boxOf(page.getByRole("button", { name: "In the page" }))).toEqual(button);
  });
}

test("on paper every word is there, and no More", async ({ page }) => {
  await page.setViewportSize({ width: 260, height: 600 });
  await open(page, "Plain");
  await expect(word(page, "More")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(word(page, "More")).toBeHidden();
  await expect(page.locator("[data-slot=navigation-menu-item]:visible")).toHaveCount(4);
  for (const item of await page.locator("[data-slot=navigation-menu-item]:visible").all()) {
    expect((await boxOf(item)).right).toBeLessThanOrEqual(260);
  }
});

test.describe("under a finger", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 700 } });

  test("one tap opens a panel, and it stays", { tag: "@engines" }, async ({ page }) => {
    await open(page, "Plain");
    await word(page, "Guides").tap();
    await expect(link(page, "Bread")).toBeVisible();
    await page.waitForTimeout(600);
    await expect(link(page, "Bread")).toBeVisible();
    await word(page, "Tools").tap();
    await expect(link(page, "Bowls")).toBeVisible();
    await page.waitForTimeout(600);
    await expect(link(page, "Bowls")).toBeVisible();
    await word(page, "Tools").tap();
    await expect(link(page, "Bowls")).toBeHidden();
    await word(page, "Guides").tap();
    await expect(link(page, "Bread")).toBeVisible();
    await page.touchscreen.tap(370, 650);
    await expect(link(page, "Bread")).toBeHidden();
  });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("nothing moves", async ({ page }) => {
    await open(page, "Plain");
    await word(page, "Guides").click();
    await expect(link(page, "Bread")).toBeVisible();
    await word(page, "Flour").click();
    expect(
      await page.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        return document.getAnimations().length;
      }),
    ).toBe(0);
  });
});
