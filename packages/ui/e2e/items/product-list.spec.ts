import { expect, type Locator, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "product-list", show: "block" };
const goods = (page: Page) => page.getByRole("list", { name: "Products" });
const names = (page: Page) => goods(page).getByRole("heading").allTextContents();
const queryOf = (page: Page, name: string) => new URL(page.url()).searchParams.getAll(name);

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("what is chosen stands in the address, and Back takes off one filter after the other", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const side = page.getByRole("group", { name: "Filter", exact: true });
  await side.getByRole("checkbox", { name: /^Lamps/ }).click();
  await expect.poll(() => names(page)).toHaveLength(5);
  await expect.poll(() => queryOf(page, "department")).toEqual(["lamps"]);
  await side.getByRole("checkbox", { name: /^Moss/ }).click();
  await expect.poll(() => names(page)).toEqual(["Reading lamp"]);
  await expect.poll(() => queryOf(page, "colour")).toEqual(["moss"]);
  // The link leads to the lamp in moss.
  await expect(goods(page).getByRole("link")).toHaveAttribute(
    "href",
    "/goods/reading-lamp?colour=moss",
  );
  await page.goBack();
  await expect.poll(() => names(page)).toHaveLength(5);
  await page.goBack();
  await expect.poll(() => names(page)).toHaveLength(12);
});

test("on a phone the filters wait for their button, which says how many there will be", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await openPiece(page, show);
  await expect(page.getByRole("group", { name: "Filter", exact: true })).toBeHidden();
  const before = await names(page);
  await page.getByRole("button", { name: "Filter" }).click();
  const panel = page.getByRole("dialog", { name: "Filter" });
  await panel.getByRole("checkbox", { name: /^Lamps/ }).click();
  await panel.getByRole("checkbox", { name: /^Charcoal/ }).click();
  await expect(panel.getByRole("button", { name: "Show 2 products" })).toBeVisible();
  // Shut without it, nothing has changed.
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  expect(await names(page)).toEqual(before);
  await page.getByRole("button", { name: "Filter" }).click();
  await panel.getByRole("checkbox", { name: /^Lamps/ }).click();
  await panel.getByRole("button", { name: "Show 5 products" }).click();
  await expect(panel).toBeHidden();
  expect(await names(page)).toHaveLength(5);
  await expect(page.getByRole("button", { name: "Filter (1)" })).toBeFocused();
});

test("Back shuts the filters on a phone and leaves the list alone, and then takes off a filter", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await openPiece(page, show);
  const panel = page.getByRole("dialog", { name: "Filter" });
  const open = async (name: string) => {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(panel).toBeVisible();
  };
  await open("Filter");
  await panel.getByRole("checkbox", { name: /^Lamps/ }).click();
  await panel.getByRole("button", { name: "Show 5 products" }).click();
  await expect(panel).toBeHidden();
  await expect.poll(() => queryOf(page, "department")).toEqual(["lamps"]);

  await open("Filter (1)");
  await panel.getByRole("checkbox", { name: /^Charcoal/ }).click();
  await page.goBack();
  await expect(panel).toBeHidden();
  expect(await names(page)).toHaveLength(5);
  expect(queryOf(page, "department")).toEqual(["lamps"]);
  await expect(page.getByRole("button", { name: "Filter (1)" })).toBeFocused();

  // Shut by a key it leaves nothing behind, so the next Back is for the filter.
  await open("Filter (1)");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect.poll(() => page.evaluate(() => history.state?.productListPanel)).toBeUndefined();
  await page.goBack();
  await expect.poll(() => names(page)).toHaveLength(12);
  expect(queryOf(page, "department")).toEqual([]);
});

test("a change made far down leads to the start of the list, below the bar", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await openPiece(page, show);
  const top = () => goods(page).evaluate((list) => list.getBoundingClientRect().top);
  const barAt = async () => {
    const box = await page.getByRole("button", { name: /^Filter/ }).boundingBox();
    return (box?.y ?? 0) + (box?.height ?? 0);
  };
  const goDown = async () => {
    await page.getByRole("button", { name: "Show more" }).scrollIntoViewIfNeeded();
    expect(await top()).toBeLessThan(-500);
  };
  await goDown();
  await page.getByRole("button", { name: "Filter" }).click();
  const panel = page.getByRole("dialog", { name: "Filter" });
  await panel.getByRole("checkbox", { name: /^In stock/ }).click();
  await panel.getByRole("button", { name: /^Show \d+ products/ }).click();
  await expect(panel).toBeHidden();
  await expect.poll(top).toBeGreaterThanOrEqual(await barAt());
  await expect.poll(top).toBeLessThan(200);
  // The order, too.
  await goDown();
  await page.getByRole("combobox", { name: "Sort by" }).click();
  await page.getByRole("option", { name: "Lowest price first" }).click();
  await expect.poll(top).toBeGreaterThanOrEqual(await barAt());
  await expect.poll(top).toBeLessThan(200);
});

test("the button of the filters keeps its number while the panel shuts", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 780 });
  await openPiece(page, show);
  await page.getByRole("button", { name: "Filter" }).click();
  const panel = page.getByRole("dialog", { name: "Filter" });
  await panel.getByRole("checkbox", { name: /^Lamps/ }).click();
  const button = panel.getByRole("button", { name: "Show 5 products" });
  await button.evaluate((element) => {
    const seen = new Set([element.textContent]);
    Object.assign(window, { seen });
    new MutationObserver(() => seen.add(element.textContent)).observe(element, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
  await button.click();
  await expect(panel).toBeHidden();
  expect(await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen])).toEqual(
    ["Show 5 products"],
  );
});

test("the bar with Filter and the order stays in sight, and two cards fit beside each other at 320 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPiece(page, show);
  const cards = goods(page).getByRole("listitem");
  const [first, second] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()];
  expect(first?.y).toBe(second?.y);
  await cards.nth(9).scrollIntoViewIfNeeded();
  const bar = await page.getByRole("button", { name: "Filter" }).boundingBox();
  expect(bar?.y).toBeGreaterThanOrEqual(0);
  expect(bar?.y).toBeLessThan(60);
  // The bar lies over the cards, and not under what is lifted in them.
  const over = await page.getByRole("button", { name: "Filter" }).evaluate((button) => {
    const { left, top, width, height } = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
  expect(over).toBe(true);
});

test("with text twice as large nothing is cut on a phone, and two prices have room", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, show);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const isCut = (part: Locator) => part.evaluate((one) => one.scrollWidth > one.clientWidth + 1);
  const order = page.getByRole("combobox", { name: "Sort by" });
  await order.click();
  await page.getByRole("option", { name: "Highest price first" }).click();
  await expect(order).toHaveText("Highest price first");
  expect(await isCut(order.locator("[data-slot=select-value]"))).toBe(false);
  await page.getByRole("button", { name: "Filter" }).click();
  const panel = page.getByRole("dialog", { name: "Filter" });
  await panel.getByRole("checkbox", { name: /^In stock/ }).click();
  expect(await isCut(panel.getByRole("button", { name: /^Show \d+ products/ }))).toBe(false);
  // Beside each other they would show the sign of the currency and nothing else.
  for (const end of ["From", "To"]) {
    const field = await panel.getByRole("textbox", { name: end }).boundingBox();
    expect(field?.width).toBeGreaterThan(120);
  }
});

test("Show more with a key goes on at the first new product, and Back doesn't undo it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const length = await page.evaluate(() => history.length);
  await page.getByRole("button", { name: "Show more" }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => names(page)).toHaveLength(24);
  await expect(goods(page).getByRole("listitem").nth(12)).toBeFocused();
  await expect.poll(() => queryOf(page, "page")).toEqual(["2"]);
  expect(await page.evaluate(() => history.length)).toBe(length);
});

test("a price is dragged first and sought afterwards", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const highest = page.getByRole("slider", { name: "Highest price" });
  await highest.focus();
  // From 1,000 to the first stop below, and on to the one that is a price.
  for (let press = 0; press < 3; press++) await page.keyboard.press("PageDown");
  await expect.poll(() => queryOf(page, "price")).toHaveLength(1);
  const [, to] = (queryOf(page, "price")[0] ?? "").split("-");
  expect(Number(to)).toBeLessThan(1000);
  await expect(page.getByRole("button", { name: /^Remove filter: Up to €/ })).toBeVisible();
});

test("when nothing is left the button leaves out the filter that shuts out most", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const side = page.getByRole("group", { name: "Filter", exact: true });
  await side.getByRole("checkbox", { name: /^Moss/ }).click();
  const inMoss = (await names(page)).length;
  // An armchair and a bicycle cost as much, and neither is there in moss.
  await side.getByRole("textbox", { name: "From" }).fill("500");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Nothing here is all of that at once")).toBeVisible();
  await page.getByRole("button", { name: /^Leave out “Price”/ }).click();
  await expect.poll(async () => (await names(page)).length).toBe(inMoss);
  await expect(side.getByRole("checkbox", { name: /^Moss/ })).toBeChecked();
  await expect(side.getByRole("textbox", { name: "From" })).toHaveValue("");
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "only Chromium takes a finger that moves",
  );
  test("a price is dragged, and the panel around it stays", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await openPiece(page, show);
    await page.getByRole("button", { name: "Filter" }).tap();
    const panel = page.getByRole("dialog", { name: "Filter" });
    const thumb = panel.locator("[data-slot=slider-thumb]").first();
    await thumb.scrollIntoViewIfNeeded();
    const box = await thumb.boundingBox();
    if (!box) throw new Error("No thumb");
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const finger = await page.context().newCDPSession(page);
    const move = (type: "touchStart" | "touchMove" | "touchEnd", by: number) =>
      finger.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: x + by, y }],
      });
    await move("touchStart", 0);
    // The way that would push the panel out of the window.
    for (let by = 15; by <= 150; by += 15) await move("touchMove", by);
    const pushed = await panel.evaluate((one) => one.getBoundingClientRect().right);
    await move("touchEnd", 0);
    expect(pushed).toBeCloseTo(390, 0);
    await expect(panel.getByRole("textbox", { name: "From" })).not.toHaveValue("");
    await expect(panel).toBeVisible();
  });
});

test("without scripts it says how many goods there are, and shows nothing that does nothing", async ({
  browser,
  page,
}) => {
  await openPiece(page, show);
  const number = /^\d+ products$/;
  const count = (page: Page) => page.locator("p").filter({ hasText: number });
  const told = await count(page).textContent();
  const still = await withoutScripts(browser, page);
  await expect(count(still)).toBeVisible();
  await expect(count(still)).toHaveText(told ?? "none");
  await expect(still.getByRole("combobox")).toHaveCount(0);
  await expect(still.getByRole("button", { name: "Filter" })).toHaveCount(0);
  await still.context().close();
});
