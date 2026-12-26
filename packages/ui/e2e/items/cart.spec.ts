import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/cart.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It isn't there.");
  return found;
};

for (const size of [
  { width: 1000, height: 700 },
  { width: 360, height: 560 },
]) {
  test(`with fifty lines the way to pay stays in sight, ${size.width}px`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize(size);
    await openPage(page);
    await page.getByRole("button", { name: /^Cart/ }).click();
    const drawer = page.getByRole("dialog", { name: "Cart 50 items" });
    const title = drawer.getByRole("heading", { name: "Cart 50 items" });
    const pay = drawer.getByRole("button", { name: "Check out" });
    const lines = drawer.getByRole("listitem");
    await expect(lines.first()).toBeInViewport({ ratio: 1 });
    await expect(pay).toBeInViewport({ ratio: 1 });
    await expect(lines.last()).not.toBeInViewport();

    await lines.last().scrollIntoViewIfNeeded();
    await expect(lines.last()).toBeInViewport({ ratio: 1 });
    await expect(lines.first()).not.toBeInViewport();
    await expect(title).toBeInViewport({ ratio: 1 });
    await expect(pay).toBeInViewport({ ratio: 1 });
  });
}

test("a drawer is named by its title, which has the focus until it closes", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const opener = page.getByRole("button", { name: /^Cart/ });
  await opener.focus();
  await page.keyboard.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Cart 50 items" });
  await expect(drawer.getByRole("heading", { name: "Cart 50 items" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();
});

test("on a very low screen all of the drawer scrolls, and a line can still be reached", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 260 });
  await openPage(page);
  await page.getByRole("button", { name: /^Cart/ }).click();
  const drawer = page.getByRole("dialog");
  const more = drawer.getByRole("button", { name: "Increase quantity of Book 3", exact: true });
  await more.click();
  const number = drawer.getByRole("textbox", { name: "Quantity, Book 3", exact: true });
  await expect(number).toHaveValue("2");
  await drawer.getByRole("button", { name: "Check out" }).click();
});

test("large text on a small phone leaves room for the goods, and all of the drawer scrolls", async ({
  page,
}) => {
  // Just above the height at which every window scrolls as a whole.
  await page.setViewportSize({ width: 320, height: 600 });
  await openPage(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await page.getByRole("button", { name: /^Cart/ }).click();
  const drawer = page.getByRole("dialog");
  const number = drawer.getByRole("textbox", { name: "Quantity, Book 3", exact: true });
  const goods = await box(drawer.locator("[data-slot=cart-body]"));
  expect(goods.height).toBeGreaterThan((await box(number)).height * 1.5);
  await drawer.getByRole("button", { name: "Increase quantity of Book 3", exact: true }).click();
  await expect(number).toHaveValue("2");
  await drawer.getByRole("button", { name: "Check out" }).click();
});

test("Undo takes the place of a line and gets the focus, and gives it back", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const cart = page.locator("#page");
  await expect(cart.getByText("€120.00")).toBeVisible();
  await cart.getByRole("button", { name: "Remove Book 2", exact: true }).focus();
  await page.keyboard.press("Enter");
  const undo = cart.getByRole("button", { name: "Undo removing Book 2", exact: true });
  await expect(undo).toBeFocused();
  await expect(cart.getByText("€110.00")).toBeVisible();
  await expect(cart.getByRole("listitem").nth(1)).toContainText("Book 2 removed");
  await page.keyboard.press("Enter");
  await expect(cart.getByRole("button", { name: "Remove Book 2", exact: true })).toBeFocused();
  await expect(cart.getByRole("listitem").nth(1)).toContainText("Book 2");
  await expect(cart.getByText("€120.00")).toBeVisible();
});

test("the arrow down takes a line out below 1, and 0 does when it is typed", async ({ page }) => {
  await openPage(page);
  const cart = page.locator("#page");
  await cart.getByRole("textbox", { name: "Quantity, Book 1", exact: true }).focus();
  await page.keyboard.press("ArrowUp");
  await expect(cart.getByText("€130.00")).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(cart.getByRole("button", { name: "Undo removing Book 1" })).toBeFocused();
  await cart.getByRole("textbox", { name: "Quantity, Book 3" }).fill("0");
  await page.keyboard.press("Enter");
  await expect(cart.getByRole("button", { name: "Undo removing Book 3" })).toBeFocused();
  await expect(cart.getByText("€100.00")).toBeVisible();
});

test("where there is room the total stands beside the lines and stays there", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await openPage(page);
  const [list, foot] = [
    page.locator("#page [data-slot=cart-list]"),
    page.locator("#page [data-slot=cart-footer]"),
  ];
  const [lines, total] = [await box(list), await box(foot)];
  expect(total.x).toBeGreaterThan(lines.x + lines.width);
  expect(total.y).toBeCloseTo(lines.y, 0);
  await page.locator("#page").getByRole("listitem").nth(9).scrollIntoViewIfNeeded();
  await expect(foot).toBeInViewport({ ratio: 1 });
});

test("on a phone the total comes below the lines, and what is saved below that", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await openPage(page);
  const place = async (slot: string) =>
    (await box(page.locator(`#narrow [data-slot=${slot}]`).first())).y;
  const places = [await place("cart-header"), await place("cart-list")];
  places.push(await place("cart-footer"), await place("cart-saved"));
  expect(places).toEqual([...places].sort((a, b) => a - b));
  const wide = page.locator("#page");
  const [list, foot] = [
    await box(wide.locator("[data-slot=cart-list]")),
    await box(wide.locator("[data-slot=cart-footer]")),
  ];
  expect(foot.y).toBeGreaterThan(list.y + list.height);
  expect(foot.width).toBeCloseTo(list.width, 0);
});

test("a panel in which nothing can be pressed is scrolled with the keys", async ({ page }) => {
  await openPage(page);
  const panel = page.locator("#read");
  const lines = panel.getByRole("group", { name: "Cart, 9 items" });
  await expect(lines).toBeVisible();
  await expect(panel.getByRole("listitem").last()).not.toBeInViewport();
  await lines.focus();
  await page.keyboard.press("End");
  await expect(panel.getByRole("listitem").last()).toBeInViewport({ ratio: 1 });
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`long words and large numbers fit into 220 pixels, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openPage(page, { dir });
    const outer = await box(page.locator("#narrow"));
    // The buttons reach out by the room beside their words, so that these stand in line.
    const parts =
      "#narrow [data-slot]:not([data-slot=cart-line-actions], [data-slot=cart-line-remove])";
    for (const part of await page.locator(parts).all()) {
      const inner = await part.boundingBox();
      // What only a screen reader reads is one pixel wide.
      if (!inner || inner.width <= 1) continue;
      expect(inner.x).toBeGreaterThanOrEqual(outer.x - 0.5);
      expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
    }
    expect(
      await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      }),
    ).toBe(0);
  });
}
