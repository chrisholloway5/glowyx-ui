import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("json-viewer");

const rows = (page: Page) => page.getByRole("treeitem");
/** By its whole name. A hidden word may have a space before its comma. */
const row = (page: Page, name: string) =>
  page.getByRole("treeitem", {
    name: new RegExp(`^${name.replace(/[[\]{}]/g, "\\$&").replace(/, (?=\w+$)/, " ?, ")}$`),
  });
const scroller = (page: Page) => page.locator("[data-slot=json-viewer-scroller]");
/** Whether an element is wholly inside the box that scrolls it. */
const isInside = async (inner: Locator, outer: Locator) => {
  const [a, b] = [await inner.boundingBox(), await outer.boundingBox()];
  return a !== null && b !== null && a.y >= b.y && a.y + a.height <= b.y + b.height;
};

test("moves nothing when it hydrates, and lets nothing stick out", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const places = () =>
    rows(page).evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().top)));
  await open(page, "Small", { hydrate: "never" });
  const sent = await places();
  expect(sent).toHaveLength(10);
  await open(page, "Small");
  expect(await places()).toEqual(sent);
  const spills = await page
    .locator("[data-slot=json-viewer], [data-slot=json-viewer-scroller]")
    .evaluateAll((all) => all.map((one) => one.scrollWidth - one.clientWidth));
  expect(spills).toEqual([0, 0]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("calls each line by what stands in it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Small");
  await expect(row(page, "id: 1042, number")).toBeVisible();
  await expect(row(page, 'name: "Shade", text')).toBeVisible();
  await expect(row(page, "items: [ 2 ], list")).toBeVisible();
});

test("a search goes to a line far away, and leaves the page where it is", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Many");
  await page.getByRole("searchbox").fill("braga");
  const match = page.locator("[data-slot=json-viewer-row][data-current]");
  await expect(match).toHaveAttribute("data-tree-row", "rows[4321].city");
  await expect.poll(() => isInside(match, scroller(page))).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await rows(page).count()).toBeLessThan(120);

  await page.keyboard.press("ArrowDown");
  await expect(match).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page.locator('[data-tree-row="rows[4321].id"]')).toBeFocused();
});

test("the keys go to the end of a long tree and back", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Many");
  await rows(page).first().focus();
  await page.keyboard.press("End");
  const last = page.locator('[data-tree-row="rows[49900\u202649999]"]');
  await expect(last).toBeFocused();
  await expect.poll(() => isInside(last, scroller(page))).toBe(true);
  await page.keyboard.press("Home");
  await expect(page.locator('[data-tree-row="."]')).toBeFocused();
  await expect.poll(() => scroller(page).evaluate((el) => el.scrollTop)).toBeLessThan(10);
});

test("text can be marked, and then has the browser's own menu", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Small");
  await page.evaluate(() => {
    window.addEventListener("contextmenu", (event) => {
      document.title = event.defaultPrevented ? "ours" : "the browser's";
    });
  });
  const value = row(page, 'name: "Ana Silva", text').locator("[data-slot=json-viewer-value]");
  await value.dblclick();
  const marked = () => page.evaluate(() => document.getSelection()?.toString().trim());
  expect(await marked()).toMatch(/^"?(Ana|Silva)"?$/);
  await value.dispatchEvent("contextmenu", { bubbles: true, cancelable: true });
  await expect(page).toHaveTitle("the browser's");

  await page.evaluate(() => document.getSelection()?.removeAllRanges());
  await value.dispatchEvent("contextmenu", { bubbles: true, cancelable: true });
  await expect(page).toHaveTitle("ours");
  await expect(page.getByRole("menuitem", { name: "Copy path" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);

  // With the keys, the focus comes back to the line.
  const token = page.locator('[data-tree-row="customer.token"]');
  await token.focus();
  await token.dispatchEvent("contextmenu", { bubbles: true, cancelable: true });
  await page.getByRole("menuitem", { name: "Copy path" }).press("Enter");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(token).toBeFocused();
});

test("reads from left to right on a page that doesn't", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Small", { dir: "rtl" });
  const items = row(page, "items: [ 2 ], list");
  await items.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(items).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("ArrowRight");
  await expect(items).toHaveAttribute("aria-expanded", "true");
});

test("scrolls to where a long text breaks", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Broken");
  const text = page.getByRole("region", { name: "Settings" });
  const mark = page.locator("[data-slot=json-viewer-break]");
  await expect(mark).toHaveText("n");
  expect(await isInside(mark, text)).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
