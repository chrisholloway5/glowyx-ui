import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { needs } from "./engines.js";

const open = fixture("../items/use-keyboard-inset.fixture", "body{margin:0}");

test.use({ viewport: { width: 390, height: 800 } });

/** No browser here has a keyboard on the screen: this says what one would, and leaves the rest alone. */
const keyboard = (page: Page, seen: { height: number; offsetTop?: number }) =>
  page.evaluate(({ height, offsetTop = 0 }) => {
    const view = window.visualViewport as VisualViewport;
    Object.defineProperty(view, "height", { value: height, configurable: true });
    Object.defineProperty(view, "offsetTop", { value: offsetTop, configurable: true });
    view.dispatchEvent(new Event("resize"));
  }, seen);
const bottom = (page: Page) =>
  page.getByTestId("bar").evaluate((el) => el.getBoundingClientRect().bottom);

test("the bar stands on the keyboard, also when the page is pushed up", async ({ page }) => {
  await open(page);
  const tabs = page.getByTestId("tabs");
  await expect(tabs).toBeVisible();
  const window = await page.evaluate(() => innerHeight);
  expect(await bottom(page)).toBe(window);
  await keyboard(page, { height: window - 300 });
  await expect(tabs).toBeHidden();
  expect(await bottom(page)).toBe(window - 300);
  await keyboard(page, { height: window - 300, offsetTop: 120 });
  await expect.poll(() => bottom(page)).toBe(window - 180);
  await keyboard(page, { height: window });
  await expect(tabs).toBeVisible();
  expect(await bottom(page)).toBe(window);
});

test("the bar and the tabs change in the same picture", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("tabs")).toBeVisible();
  const pictures = await page.evaluate(async () => {
    const view = window.visualViewport as VisualViewport;
    const bar = document.querySelector<HTMLElement>("[data-testid=bar]");
    const tabs = document.querySelector<HTMLElement>("[data-testid=tabs]");
    const seen: string[] = [];
    // Told after layout, just before each picture is drawn.
    const observer = new ResizeObserver(() =>
      seen.push(`${bar?.style.getPropertyValue("--glowyx-keyboard-inset")} ${tabs?.hidden}`),
    );
    if (bar) observer.observe(bar);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    Object.defineProperty(view, "height", { value: innerHeight - 300, configurable: true });
    view.dispatchEvent(new Event("resize"));
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    return seen;
  });
  expect(pictures).toEqual(["0px false", "300px true"]);
});

test("zooming in with two fingers leaves the bar alone", async ({ page, browserName }) => {
  needs("a page zoomed by two fingers", browserName);
  await open(page);
  await expect(page.getByTestId("tabs")).toBeVisible();
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
  await expect.poll(() => page.evaluate(() => window.visualViewport?.scale)).toBe(2);
  expect(
    await page.evaluate(() => innerHeight - (window.visualViewport?.height ?? 0)),
  ).toBeGreaterThan(80);
  // The hook answers in the next frame.
  await page.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
  });
  await expect(page.getByTestId("tabs")).toBeVisible();
  expect(
    await page
      .getByTestId("bar")
      .evaluate((el) => el.style.getPropertyValue("--glowyx-keyboard-inset")),
  ).toBe("0px");
});
