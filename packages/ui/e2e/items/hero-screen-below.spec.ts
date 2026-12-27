import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "hero-screen-below", show: "block" };

const screenOf = (page: Page) => page.locator("[data-slot=browser-frame]");
const height = (page: Page) =>
  page.locator("[data-slot=hero]").evaluate((hero) => hero.getBoundingClientRect().height);

test("shows the top of the screen above the fold of a small laptop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openPiece(page, show);
  const top = await screenOf(page).evaluate((frame) => frame.getBoundingClientRect().top);
  expect(720 - top).toBeGreaterThanOrEqual(160);
});

test("fades by a mask, and not in forced colours", async ({ page, browserName }) => {
  await openPiece(page, show);
  const mask = () =>
    screenOf(page).evaluate((frame) => getComputedStyle(frame.parentElement as Element).maskImage);
  expect(await mask()).toContain("linear-gradient");
  if (browserName === "webkit") return; // It has no forced colours.
  await page.emulateMedia({ forcedColors: "active" });
  expect(await mask()).toBe("none");
  // The captions reach into what has faded: now there is a picture.
  const gap = await screenOf(page).evaluate((frame) => {
    const captions = document.querySelector("[data-slot=hero] ul") as HTMLElement;
    const picture = frame.parentElement as HTMLElement;
    return captions.getBoundingClientRect().top - picture.getBoundingClientRect().bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(0);
});

test("is as high before, while and after the screen stands up", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openPiece(page, show, { props: { look: "rising" } });
  const before = await height(page);
  for (const y of [120, 400, 5000]) {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await page.evaluate(() => window.probes.frames(3));
    expect(await height(page)).toBe(before);
  }
});

test("the screen stands from the start with reduced motion", { tag: "@engines" }, async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 720 });
  await openPiece(page, show, { props: { look: "rising" } });
  const flat = await screenOf(page).evaluate((frame) => {
    const { width } = frame.getBoundingClientRect();
    return Math.abs(width - (frame as HTMLElement).offsetWidth);
  });
  expect(flat).toBeLessThan(0.5);
});

test("a phone sees the picture from edge to edge, without the window's bar", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openPiece(page, show);
  const { left, right } = await screenOf(page).evaluate((frame) => {
    const box = frame.getBoundingClientRect();
    return { left: box.left, right: box.right };
  });
  expect([left, right]).toEqual([0, 360]);
  await expect(page.locator("[data-slot=browser-frame-bar]")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
