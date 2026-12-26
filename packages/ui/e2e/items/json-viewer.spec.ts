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
  /** Whether the browser is left to open its own menu. */
  const isLeft = (line: Locator) =>
    line.evaluate((element) =>
      element.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })),
    );
  const value = row(page, 'name: "Ana Silva", text').locator("[data-slot=json-viewer-value]");
  // Past the quote, on the first word.
  await value.dblclick({ position: { x: 18, y: 7 } });
  const marked = () => page.evaluate(() => document.getSelection()?.toString().trim());
  expect(await marked()).toBe("Ana");
  expect(await isLeft(value)).toBe(true);

  await page.evaluate(() => document.getSelection()?.removeAllRanges());
  expect(await isLeft(value)).toBe(false);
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
  // The n could still be the start of null.
  await expect(mark).toHaveText("o");
  expect(await isInside(mark, text)).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("forty levels stay readable at 320 px", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, "Deep");
  await rows(page).first().focus();
  await page.keyboard.press("End");
  const last = row(page, 'end: "the bottom", text');
  await expect(last).toBeFocused();
  const line = await last.locator("[data-slot=json-viewer-line]").boundingBox();
  expect(line?.width).toBeGreaterThan(100);
  expect((line?.x ?? 0) + (line?.width ?? 0)).toBeLessThanOrEqual(320);
  expect(await scroller(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

test("shows what a stranger sent, and runs none of it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Hostile");
  await expect(row(page, 'site: "javascript:window.ran=1", text')).toBeVisible();
  await expect(page.getByText("123456789012345678901234567890")).toBeVisible();
  expect(await page.evaluate(() => "ran" in window)).toBe(false);
  expect(await scroller(page).locator("a, img, script").count()).toBe(0);
  // The colon stands behind the key, although a sign in the key turns what follows it.
  const turned = rows(page).nth(3);
  const [key, value] = await Promise.all(
    ["name", "value"].map((part) =>
      turned.locator(`[data-slot=json-viewer-${part}]`).boundingBox(),
    ),
  );
  expect((key?.x ?? 0) + (key?.width ?? 0)).toBeLessThan(value?.x ?? 0);
  const colon = await turned.locator("[data-slot=json-viewer-line]").evaluate((line) => {
    const text = [...line.querySelectorAll("span")].find((one) => one.textContent === ": ");
    return text?.getBoundingClientRect().left ?? 0;
  });
  expect(colon).toBeGreaterThanOrEqual((key?.x ?? 0) + (key?.width ?? 0) - 1);
});

test("reads and searches five megabytes", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Large");
  await page.getByRole("button", { name: "Load", exact: true }).click();
  await expect(page.locator("output")).toHaveText(/^\d{7}$/);
  expect(Number(await page.locator("output").textContent())).toBeGreaterThan(5_000_000);
  expect(await rows(page).count()).toBeLessThan(120);
  const count = page.locator("[data-slot=json-viewer-count]");
  await page.getByRole("searchbox").fill("p39999@");
  await expect(count).toHaveText("1 of 1");
  await expect(page.locator("[data-slot=json-viewer-row][data-current]")).toHaveAttribute(
    "data-tree-row",
    "[39999].email",
  );
  await page.getByRole("button", { name: "Load zeros" }).click();
  await expect(count).toHaveText("No matches in the first 1,000,000 lines");
});
