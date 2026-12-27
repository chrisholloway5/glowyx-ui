import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("scroll-progress");
test.use({ viewport: { width: 500, height: 600 } });

const fill = "[data-slot=scroll-progress-fill]";
const box = (page: Page, slot: string) =>
  page
    .locator(`[data-slot=scroll-progress-${slot}]`)
    .first()
    .evaluate((el) => {
      const { left, right, top, bottom, width, height } = el.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    });
/** How much of each bar is full, from its start, in percent. */
const full = (page: Page) =>
  page.locator(fill).evaluateAll((all) =>
    all.map((el) => {
      const own = el.getBoundingClientRect();
      const bar = (el.parentElement as Element).getBoundingClientRect();
      const rtl = getComputedStyle(el).direction === "rtl";
      const share = rtl ? bar.right - own.left : own.right - bar.left;
      return Math.round((share / bar.width) * 100);
    }),
  );
const scrollTo = (page: Page, top: number) =>
  page.evaluate((to) => window.scrollTo({ top: to, behavior: "instant" }), top);
const scrollArea = (page: Page, i: number, to: ScrollToOptions) =>
  page
    .locator(`[data-area="${i}"]`)
    .evaluate((el, options) => el.scrollTo({ ...options, behavior: "instant" }), to);

/** Some browsers draw it by themselves; in others, and here in all of them, our script does. */
const ways = ["browser", "script"] as const;
const take = (page: Page, way: (typeof ways)[number]) =>
  way === "script"
    ? page.addInitScript(() => Reflect.deleteProperty(window, "ScrollTimeline"))
    : undefined;

for (const way of ways) {
  test(`it follows the page to its very end, by ${way}`, { tag: "@engines" }, async ({ page }) => {
    await take(page, way);
    await open(page, "Page");
    const bar = page.getByRole("progressbar", { name: "Read" });
    await expect(bar).toBeVisible();
    await expect.poll(() => full(page)).toEqual([0]);
    await scrollTo(page, 1200);
    await expect.poll(() => full(page)).toEqual([50]);
    await expect(bar).toHaveAttribute("aria-valuenow", "50");
    await scrollTo(page, 9999);
    await expect.poll(() => full(page)).toEqual([100]);
    await expect(bar).toHaveAttribute("aria-valuenow", "100");
    const { right, width } = await box(page, "fill");
    expect(right).toBeCloseTo(width, 1);
  });

  test(`it is full where the article ends, by ${way}`, { tag: "@engines" }, async ({ page }) => {
    await take(page, way);
    await open(page, "Article");
    await scrollTo(page, 300);
    await expect.poll(() => full(page)).toEqual([0]);
    await scrollTo(page, 1000);
    await expect.poll(() => full(page)).toEqual([50]);
    await scrollTo(page, 1700);
    await expect.poll(() => full(page)).toEqual([100]);
    await scrollTo(page, 2500);
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    expect(await full(page)).toEqual([100]);
  });

  test(`from right to left it grows from the right, by ${way}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await take(page, way);
    await open(page, "RightToLeft");
    await scrollTo(page, 500);
    await expect.poll(() => full(page)).toEqual([25]);
    const [own, bar] = await Promise.all([box(page, "fill"), box(page, "bar")]);
    expect(own.right).toBeGreaterThan(bar.right);
    expect(own.left).toBeCloseTo(bar.right - bar.width / 4, 0);
  });

  test(`it follows an area sideways, both ways round, by ${way}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await take(page, way);
    await open(page, "Sideways");
    await scrollArea(page, 0, { left: 250 });
    await scrollArea(page, 1, { left: -750 });
    await expect.poll(() => full(page)).toEqual([25, 75]);
    await expect(page.getByRole("progressbar", { name: "Right" })).toHaveAttribute(
      "aria-valuenow",
      "75",
    );
  });

  test(`each section has a bar of its own, and the last ones fill too, by ${way}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await take(page, way);
    await open(page, "Steps");
    await scrollArea(page, 0, { top: 315 });
    await expect.poll(() => full(page)).toEqual([50, 0, 0]);
    await scrollArea(page, 0, { top: 650 });
    await expect.poll(() => full(page)).toEqual([100, 50, 0]);
    await scrollArea(page, 0, { top: 700 });
    await expect.poll(() => full(page)).toEqual([100, 100, 100]);
  });

  test(`when more comes in it goes back and doesn't jump, by ${way}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await take(page, way);
    await open(page, "Late");
    await scrollTo(page, 500);
    await expect.poll(() => full(page)).toEqual([50]);
    // What each frame shows, from the press on.
    const seen = await page.evaluate(async (selector) => {
      const own = document.querySelector(selector) as Element;
      const share = () => (own.getBoundingClientRect().right / innerWidth) * 100;
      const shares = [share()];
      document.querySelector("button")?.click();
      for (const end = performance.now() + 5000; performance.now() < end; ) {
        await new Promise(requestAnimationFrame);
        shares.push(share());
        const eased = own.getAnimations().some((one) => one.effect?.getTiming().duration === 200);
        if (!eased && share() < 21) break;
      }
      return shares;
    }, fill);
    expect(Math.round(seen[0] ?? 0)).toBe(50);
    expect(Math.round(seen.at(-1) ?? 0)).toBe(19);
    // Never lower than where it ends, and never up again.
    for (const [i, share] of seen.entries()) {
      expect(share).toBeGreaterThan(19 - 0.5);
      expect(share).toBeLessThanOrEqual((seen[i - 1] ?? 100) + 0.1);
    }
  });
}

test("with reduced motion it goes back at once, and still follows", { tag: "@engines" }, async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Late");
  await scrollTo(page, 500);
  await expect.poll(() => full(page)).toEqual([50]);
  await page.getByRole("button", { name: "More" }).click();
  await expect.poll(() => full(page)).toEqual([19]);
  const lengths = await page
    .locator(fill)
    .evaluate((el) => el.getAnimations().map((one) => one.effect?.getTiming().duration));
  expect(lengths).not.toContain(200);
});

test("the browser draws it where it can", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The others may lack scroll timelines.");
  await open(page, "Page");
  await scrollTo(page, 600);
  await expect.poll(() => full(page)).toEqual([25]);
  expect(
    await page
      .locator(fill)
      .evaluate((el) => el.getAnimations().map((one) => one.timeline?.constructor.name)),
  ).toEqual(["ScrollTimeline"]);
});

test("a page that fits its window has none", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Short");
  await expect(page.locator("[data-slot=scroll-progress-track]")).toBeHidden();
  await page.setViewportSize({ width: 500, height: 100 });
  await expect(page.getByRole("progressbar")).toBeVisible();
});

test("it takes no room, before and after the page wakes up", async ({ page }) => {
  await open(page, "Page", { hydrate: 600 });
  const root = page.locator("main");
  const top = () => page.locator("#first").evaluate((el) => el.getBoundingClientRect().top);
  expect(await top()).toBe(0);
  const before = await root.evaluate((el) => el.scrollHeight);
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect(page.getByRole("progressbar")).toBeVisible();
  expect(await top()).toBe(0);
  expect(await root.evaluate((el) => el.scrollHeight)).toBe(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(500);
});

test("it stands below a header that sticks", { tag: "@engines" }, async ({ page }) => {
  await open(page, "InAShell");
  await scrollTo(page, 900);
  await expect.poll(async () => (await full(page))[0]).toBeGreaterThan(20);
  const header = await page
    .locator("[data-slot=app-shell-header]")
    .evaluate((el) => el.getBoundingClientRect().bottom);
  expect((await box(page, "track")).top).toBeCloseTo(header, 0);

  await open(page, "InAHeader");
  await scrollTo(page, 900);
  await expect.poll(async () => (await full(page))[0]).toBeGreaterThan(20);
  expect((await box(page, "track")).top).toBeCloseTo(50, 0);
});

test("at the bottom it stands on the lower edge, and never on the footer", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "AtTheBottom");
  await scrollTo(page, 400);
  await expect.poll(async () => (await box(page, "track")).bottom).toBeCloseTo(600, 0);
  await scrollTo(page, 1300);
  await expect.poll(async () => (await box(page, "track")).bottom).toBeCloseTo(200, 0);
});

test("a ring goes round its button, which stays in the middle", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Ring");
  await scrollTo(page, 1000);
  const dash = () =>
    page.locator(fill).evaluate((el) => Number.parseFloat(getComputedStyle(el).strokeDashoffset));
  await expect.poll(dash).toBeCloseTo(0.5, 2);
  const ring = await box(page, "track");
  const button = await page
    .getByRole("button")
    .evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
  expect(ring.width).toBeCloseTo(48, 0);
  expect(ring.height).toBeCloseTo(48, 0);
  expect(button.left - ring.left).toBeCloseTo(4, 0);
  expect(button.top - ring.top).toBeCloseTo(4, 0);
  // It can be pressed, though the ring lies over its corners.
  await page.getByRole("button").click({ trial: true });
  await scrollTo(page, 9999);
  await expect.poll(dash).toBe(0);
});

test("it isn't printed", async ({ page }) => {
  await open(page, "Page");
  await scrollTo(page, 900);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-slot=scroll-progress-track]")).toBeHidden();
});

test("in forced colours it can be seen", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium can force colours here.");
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "Page");
  await scrollTo(page, 1200);
  await expect(page.locator(fill)).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(page.locator(fill)).toHaveCSS("background-image", "none");
});
