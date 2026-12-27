import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-stuck.fixture", "body{margin:0}");

const stuck = (page: Page, id: string, is: boolean) =>
  expect(page.getByTestId(id)).toHaveAttribute("data-stuck", String(is));
const scroll = (page: Page, id: string, to: ScrollToOptions) =>
  page.getByTestId(id).evaluate((el, to) => el.scrollTo(to), to);
/** The browser may hold the content where it is, and scrolls on for that: in the frame after it. */
const grow = async (page: Page) => {
  await page.evaluate(() => window.grow());
  await expect(page.getByTestId("above")).toHaveCSS("height", "150px");
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
};

test("the top edge of a box with a padding and a border", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await stuck(page, "top", false);
  // It stands 62 px down and rests at 8 px, or below the padding: wherever the browser says.
  await scroll(page, "box", { top: 30 });
  await stuck(page, "top", false);
  await scroll(page, "box", { top: 70 });
  await stuck(page, "top", true);
  // The end of its section pushes it out, and it is out of its place all the same.
  await scroll(page, "box", { top: 380 });
  await stuck(page, "top", true);
  await scroll(page, "box", { top: 0 });
  await stuck(page, "top", false);
  // Measuring leaves no trace.
  await expect(page.getByTestId("top")).toHaveCSS("position", "sticky");
});

test("the top of the page, and the bottom of a box", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await stuck(page, "bottom", true);
  await scroll(page, "box", { top: 5000 });
  await stuck(page, "bottom", false);
  await page.evaluate(() => scrollTo(0, 5));
  await stuck(page, "page", true);
  await page.evaluate(() => scrollTo(0, 0));
  await stuck(page, "page", true);
});

test("the start of a table, in both directions", { tag: "@engines" }, async ({ page }) => {
  for (const [dir, way] of [
    ["ltr", 1],
    ["rtl", -1],
  ] as const) {
    await open(page, { dir });
    await stuck(page, "cell", false);
    await scroll(page, "wide", { left: 100 * way });
    await stuck(page, "cell", true);
    await scroll(page, "wide", { left: 0 });
    await stuck(page, "cell", false);
  }
});

test("content that grows above it while it sticks", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await scroll(page, "box", { top: 80 });
  await stuck(page, "top", true);
  await grow(page);
  await scroll(page, "box", { top: 80 });
  await stuck(page, "top", false);
  expect(await page.getByTestId("box").evaluate((el) => el.scrollTop)).toBe(80);
});

test("content that grows beside it, in a box that keeps its size", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await scroll(page, "flat", { top: 60 });
  await stuck(page, "inner", true);
  await scroll(page, "flat", { top: 0 });
  await stuck(page, "inner", false);
  await page.waitForTimeout(300);
  await grow(page);
  await scroll(page, "flat", { top: 100 });
  await page.waitForTimeout(100);
  await stuck(page, "inner", false);
  await scroll(page, "flat", { top: 160 });
  await stuck(page, "inner", true);
});
