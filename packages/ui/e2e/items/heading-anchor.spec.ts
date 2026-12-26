import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "../clipboard.js";
import { itemPage } from "./page.js";

const { open } = itemPage("heading-anchor");
test.use({ viewport: { width: 900, height: 700 } });

const sign = (page: Page) => page.getByRole("button", { name: /^Copy link/ });
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
type Line = Awaited<ReturnType<typeof linesOf>>[number];
/** How far the sign's middle is from that of a line, in parts of the line's height. */
const offMiddle = async (button: Locator, line: Line | undefined) => {
  if (!line) throw new Error("It has no lines");
  const { y, bottom } = await boxOf(button);
  return Math.abs((y + bottom) / 2 - (line.y + line.bottom) / 2) / (line.bottom - line.y);
};
/** The box of each line of a heading's words. */
const linesOf = (heading: Locator) =>
  heading.evaluate((el) =>
    [...el.getClientRects()].map(({ x, y, right, bottom }) => ({ x, y, right, bottom })),
  );
const shown = (part: Locator) => expect(part).toHaveCSS("opacity", "1");
const hidden = (part: Locator) => expect(part).toHaveCSS("opacity", "0");

test("the sign shows itself under the mouse and with the focus, and moves nothing", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  const heading = await open(page, "Plain");
  await page.mouse.move(700, 600);
  await hidden(sign(page));
  const before = await boxOf(heading);
  await heading.hover();
  await shown(sign(page));
  expect(await boxOf(heading)).toEqual(before);
  // It can be reached without losing it on the way.
  const button = await boxOf(sign(page));
  await page.mouse.move(button.x + 12, button.y + 12, { steps: 6 });
  await shown(sign(page));
  // 24 to a hundredth: Firefox counts in sixtieths of a pixel, and says 23.99998 at some places.
  expect(button.width).toBeGreaterThan(23.99);
  expect(button.height).toBeGreaterThan(23.99);
  await page.mouse.move(700, 600);
  await hidden(sign(page));
  // Safari's Tab goes to a button only when the system says so.
  if (browserName === "webkit") await sign(page).focus();
  else await page.keyboard.press("Tab");
  await expect(sign(page)).toBeFocused();
});

for (const width of [300, 420, 560, 700, 860]) {
  test(`the sign stands behind the last word and never alone, ${width} px`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width, height: 1200 });
    await open(page, "Long");
    for (const row of await page.locator("[data-slot=anchor-heading]").all()) {
      const lines = await linesOf(row.locator("[data-slot=heading]"));
      const last = lines.at(-1);
      const button = await boxOf(row.getByRole("button"));
      if (!last) throw new Error("It has no lines");
      expect(button.x - last.right).toBeGreaterThanOrEqual(3);
      expect(button.x - last.right).toBeLessThanOrEqual(6);
      // In the middle of the last line, give or take what a font has above and below its letters.
      expect(await offMiddle(row.getByRole("button"), last)).toBeLessThan(0.15);
      expect(button.right).toBeLessThanOrEqual(width - 40 + 1);
      // As high as its lines, and nothing more.
      const lineHeight = await row.evaluate((el) =>
        Number.parseFloat(getComputedStyle(el).lineHeight),
      );
      const trimmed = await row.evaluate(
        (el) => getComputedStyle(el).getPropertyValue("text-box-trim") === "trim-both",
      );
      const { height } = await boxOf(row);
      if (!trimmed) expect(height).toBeCloseTo(lineHeight * lines.length, 0);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  });
}

test("in the margin it stands beside the first line, and behind the last where there is none", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  const heading = await open(page, "Margin");
  const button = page.getByRole("button").first();
  const first = (await linesOf(heading))[0];
  let box = await boxOf(button);
  expect((first?.x ?? 0) - box.right).toBeCloseTo(4, 0);
  expect(await offMiddle(button, first)).toBeLessThan(0.15);
  // Also where the row begins at the top of the capitals.
  const trimmed = page.getByRole("heading", { name: "Trimmed" });
  expect(
    await offMiddle(page.getByRole("button").last(), (await linesOf(trimmed))[0]),
  ).toBeLessThan(0.15);
  // The way from the words to the sign leads over no gap.
  await page.mouse.move((first?.x ?? 0) + 4, (first?.y ?? 0) + 8);
  await shown(button);
  await page.mouse.move(box.x + 12, box.y + 12, { steps: 10 });
  await shown(button);

  await page.setViewportSize({ width: 500, height: 600 });
  const last = (await linesOf(heading)).at(-1);
  box = await boxOf(button);
  expect(box.x - (last?.right ?? 0)).toBeCloseTo(4, 0);
});

test("from right to left it is on the other side", async ({ page }) => {
  const heading = await open(page, "Plain", { dir: "rtl" });
  const line = (await linesOf(heading))[0];
  expect((line?.x ?? 0) - (await boxOf(sign(page))).right).toBeCloseTo(4, 0);
  const inMargin = await open(page, "Margin", { dir: "rtl" });
  const first = (await linesOf(inMargin))[0];
  expect((await boxOf(page.getByRole("button").first())).x - (first?.right ?? 0)).toBeCloseTo(4, 0);
});

test("copies the address with its question, and the page stays where it is", {
  tag: "@engines",
}, async ({ page, context, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read"]);
  await open(page, "Plain");
  await page.evaluate(() => history.replaceState(null, "", "?tab=home#old"));
  const entries = await page.evaluate(() => history.length);
  await sign(page).click();
  await expect(sign(page)).toHaveAttribute("data-copied");
  await shown(sign(page));
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#read-the-meter");
  expect(await page.evaluate(() => location.search)).toBe("?tab=home");
  expect(await page.evaluate(() => history.length)).toBe(entries);
  if (browserName === "chromium") {
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
  }
  expect(page.url()).toMatch(/\?tab=home#read-the-meter$/);
});

test("a link leads to the heading below a bar that sticks", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Page");
  const headings = page.getByRole("main").getByRole("heading", { level: 2 });
  for (const name of ["Read the meter", "日本 & more"]) {
    const heading = headings.filter({ hasText: name });
    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole("link", { name: `Link to this section ${name}` }).evaluate((el) => {
      (el as HTMLElement).click();
    });
    await expect.poll(async () => (await boxOf(heading)).y).toBeLessThan(200);
    const { y } = await boxOf(heading);
    expect(y).toBeGreaterThan(80);
    expect(y).toBeLessThan(110);
  }
  // The list of the headings has their words, and nothing of the sign.
  await expect(page.getByRole("navigation").getByRole("link")).toHaveText([
    "Read the meter",
    "日本 & more",
  ]);
});

test("a word that is wider than its box is broken, and the sign stays inside", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 700 });
  await open(page, "Narrow");
  expect((await boxOf(sign(page))).right).toBeLessThan(280);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 700 } });
  test("the sign is there all the time", async ({ page, browserName }) => {
    test.skip(browserName === "firefox", "Playwright's Firefox can't be a phone");
    await open(page, "Plain");
    await shown(sign(page));
  });
});

test("on paper there is no sign", async ({ page }) => {
  await open(page, "Plain");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-slot=anchor-heading-sign]")).toBeHidden();
});
