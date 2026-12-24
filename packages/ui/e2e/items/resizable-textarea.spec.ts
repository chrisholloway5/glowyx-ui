import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("resizable-textarea");

const box = (page: Page) => page.getByRole("textbox", { name: "Message" });
const handle = (page: Page) => page.getByRole("separator", { name: "Resize" });

/** The height of the text box in whole lines. */
const linesOf = (page: Page) =>
  box(page).evaluate((element) => {
    const style = getComputedStyle(element);
    const padding = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
    return (element.getBoundingClientRect().height - padding) / Number.parseFloat(style.lineHeight);
  });

/** As a browser that doesn't know field-sizing. */
async function withoutFieldSizing(page: Page) {
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (...args: string[]) =>
      args[0] !== "field-sizing" && supports(...(args as [string, string]));
    const style = document.createElement("style");
    style.textContent = "textarea{field-sizing:fixed !important}";
    document.addEventListener("DOMContentLoaded", () => document.head.append(style));
  });
}

test("is dragged with the mouse, line by line", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Plain");
  expect(await linesOf(page)).toBeCloseTo(2, 1);
  const area = await handle(page).boundingBox();
  if (!area) throw new Error("There is no handle.");
  expect(area.height).toBeGreaterThanOrEqual(24);
  const [x, y] = [area.x + 40, area.y + area.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 45, { steps: 5 });
  await page.mouse.move(x, y + 83, { steps: 5 });
  await page.mouse.up();
  expect(await linesOf(page)).toBeCloseTo(6, 1);
  // The edge is where the pointer let go, give or take half a line.
  const after = await handle(page).boundingBox();
  expect(Math.abs((after?.y ?? 0) - area.y - 83)).toBeLessThanOrEqual(12);
});

test("is dragged by a finger, while the page stays where it is", async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 400, height: 500 },
  });
  const page = await context.newPage();
  await open(page, "Plain");
  const area = await handle(page).boundingBox();
  if (!area) throw new Error("There is no handle.");
  const [x, y] = [area.x + 100, area.y + 12];
  const client = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", at?: number) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: at === undefined ? [] : [{ x, y: at }],
    });
  await touch("touchStart", y);
  for (const way of [20, 60, 100]) await touch("touchMove", y + way);
  await touch("touchEnd");
  expect(await linesOf(page)).toBeGreaterThan(4);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await context.close();
});

test("a long text has its height before any script has run", async ({ page }) => {
  await open(page, "Grows", { hydrate: "never" });
  expect(await linesOf(page)).toBeCloseTo(6, 1);
});

test("grows with its text up to its limit, and then the text scrolls", async ({ page }) => {
  await open(page, "Grows");
  await expect(handle(page)).toHaveAttribute("aria-valuenow", "6");
  await box(page).focus();
  await page.keyboard.press("Control+End");
  for (let i = 0; i < 8; i += 1) await page.keyboard.press("Enter");
  await expect(handle(page)).toHaveAttribute("aria-valuenow", "10");
  expect(await linesOf(page)).toBeCloseTo(10, 1);
  expect(
    await box(page).evaluate((element) => element.scrollHeight - element.clientHeight),
  ).toBeGreaterThan(0);
});

test("no cut line shows between the text and a footer", async ({ page }) => {
  await open(page, "WithFooter");
  expect(await linesOf(page)).toBeCloseTo(2, 1);
  const below = await box(page).evaluate((element) => getComputedStyle(element).paddingBottom);
  // The tips of the next line's letters begin lower than this.
  expect(Number.parseFloat(below)).toBeLessThanOrEqual(2);
});

test("starts dragging from the height its text has made", async ({ page }) => {
  await open(page, "Grows");
  await handle(page).focus();
  await page.keyboard.press("ArrowUp");
  expect(await linesOf(page)).toBeCloseTo(5, 1);
  await page.keyboard.press("Enter");
  await expect.poll(() => linesOf(page)).toBeCloseTo(6, 1);
});

test("measures its text where field-sizing is missing, and the page doesn't jump", async ({
  page,
}) => {
  await withoutFieldSizing(page);
  await open(page, "AtTheEnd");
  await expect.poll(() => linesOf(page)).toBeCloseTo(8, 1);
  await box(page).focus();
  await page.keyboard.press("Control+End");
  await page.evaluate(() => {
    scrollTo(0, document.documentElement.scrollHeight);
  });
  const before = await page.evaluate(() => scrollY);
  await page.keyboard.type("a");
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await page.keyboard.press("Enter");
  expect(await linesOf(page)).toBeCloseTo(9, 1);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThanOrEqual(before);
});

test("shows the whole text on paper", async ({ page }) => {
  await open(page, "Grows");
  await handle(page).focus();
  await page.keyboard.press("Home");
  expect(await linesOf(page)).toBeCloseTo(2, 1);
  await page.emulateMedia({ media: "print" });
  expect(await linesOf(page)).toBeCloseTo(6, 1);
  await expect(handle(page)).toBeHidden();
});
