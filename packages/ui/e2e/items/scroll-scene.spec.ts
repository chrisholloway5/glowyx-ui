import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/scroll-scene.fixture");
const host = "body{margin:0}html{overflow-anchor:none}";
test.use({ viewport: { width: 800, height: 600 } });

const at = (page: Page, name = "stage") =>
  page.getByTestId(name).evaluate((el) => Number(el.style.getPropertyValue("--scene")));
const heightOf = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((el) => el.getBoundingClientRect().height);
const topOf = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((el) => Math.round(el.getBoundingClientRect().top));
const jump = (page: Page, top: number) => page.evaluate((top) => scrollTo(0, top), top);

test("holds the stage below the bar for its length, and counts there and back", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, { host });
  // A stage of 550 is held for two screens of 600.
  expect(await heightOf(page, "scene")).toBe(1750);
  await expect.poll(() => at(page)).toBe(0);
  await jump(page, 250);
  await expect.poll(() => at(page)).toBe(0);
  await jump(page, 850);
  await expect.poll(() => at(page)).toBe(0.5);
  expect(await topOf(page, "stage")).toBe(50);
  await expect(page.getByTestId("stage")).toHaveAttribute("data-phase", "2");
  await jump(page, 1450);
  await expect.poll(() => at(page)).toBe(1);
  expect(await topOf(page, "stage")).toBe(50);
  await jump(page, 1500);
  expect(await topOf(page, "stage")).toBe(0);
  await jump(page, 0);
  await expect.poll(() => at(page)).toBe(0);
});

test("a wheel moves the page at its own speed", async ({ page }) => {
  await open(page, { host });
  await jump(page, 300);
  await page.mouse.move(300, 300);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(700);
});

test("is a plain section when there is more on it than fits", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, { host });
  await page.getByRole("button", { name: /Say more/ }).click();
  await expect(page.getByTestId("scene")).toHaveAttribute("data-flat", "");
  expect(await at(page)).toBe(1);
  expect(await heightOf(page, "scene")).toBe(await heightOf(page, "stage"));
  // Large enough a screen, and it is held again.
  await page.setViewportSize({ width: 800, height: 4000 });
  await expect(page.getByTestId("scene")).not.toHaveAttribute("data-flat");
});

test("Tab goes to the phase that shows a control", { tag: "@engines" }, async ({ page }) => {
  await open(page, { host });
  await jump(page, 260);
  await page.getByRole("button", { name: "First" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Third" })).toBeFocused();
  await expect(page.getByTestId("stage")).toHaveAttribute("data-phase", "3");
  await expect.poll(() => at(page)).toBeCloseTo(2 / 3, 2);
  // Within the phase nothing jumps.
  await jump(page, 1300);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByTestId("stage")).toHaveAttribute("data-phase", "3");
});

test("fills a panel that scrolls, and sticks in it", { tag: "@engines" }, async ({ page }) => {
  await open(page, { host });
  expect(await heightOf(page, "inner")).toBe(400);
  await page.getByTestId("panel").evaluate((el) => el.scrollTo(0, 100));
  await expect.poll(() => at(page, "inner-stage")).toBe(0.5);
  expect(await topOf(page, "inner-stage")).toBe(await topOf(page, "panel"));
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("nothing is held", async ({ page }) => {
    await open(page, { host });
    expect(await at(page)).toBe(1);
    expect(await heightOf(page, "scene")).toBe(550);
  });
});

test("a panel that nothing else fills holds it again once things may move", {
  tag: "@engines",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, { host });
  const inner = page.getByTestId("inner");
  await expect(inner).toHaveAttribute("data-flat", "");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(inner).not.toHaveAttribute("data-flat");
  expect(await heightOf(page, "inner")).toBe(400);
});

test("fills the window once the panel around it no longer scrolls", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, { host });
  await expect.poll(() => heightOf(page, "inner-stage")).toBe(200);
  await page.getByTestId("panel").evaluate((el) => {
    el.style.overflow = "visible";
    el.style.height = "auto";
  });
  await expect.poll(() => heightOf(page, "inner-stage")).toBe(600);
});

test("doesn't stretch over the paper", async ({ page }) => {
  await open(page, { host });
  await page.emulateMedia({ media: "print" });
  expect(await heightOf(page, "scene")).toBeLessThan(200);
});

test("prints what stands there at rest, and goes on where it was", async ({
  page,
  browserName,
}) => {
  await open(page, { host });
  await jump(page, 850);
  await expect.poll(() => at(page)).toBe(0.5);
  // What is there when the page is laid out for the paper: a render that comes later is too late.
  await page.getByTestId("stage").evaluate((el) => {
    matchMedia("print").addEventListener("change", ({ matches }) => {
      if (!matches) return;
      const { flat, phase } = el.dataset;
      const found = [el.style.getPropertyValue("--scene"), phase, flat === ""];
      el.setAttribute("title", found.join(" "));
    });
  });
  if (browserName === "chromium") await page.pdf();
  else {
    // The others make no file of a print, but they lay the page out for it.
    await page.emulateMedia({ media: "print" });
    await page.emulateMedia({ media: "screen" });
  }
  await expect(page.getByTestId("stage")).toHaveAttribute("title", "1 3 true");
  await expect(page.getByTestId("scene")).not.toHaveAttribute("data-flat");
  await expect.poll(() => at(page)).toBe(0.5);
});
