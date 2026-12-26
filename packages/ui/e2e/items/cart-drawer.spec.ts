import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const open = (page: Page, props: Record<string, unknown> = {}, more: object = {}) =>
  openPiece(page, { id: "cart-drawer", show: "block" }, { props, ...more });

const opener = (page: Page) => page.getByRole("button", { name: /^Cart, / });
const drawer = (page: Page) => page.getByRole("dialog", { name: /^Your cart/ });
const scrolled = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

test("Back closes the drawer and stays on the page, at the same place", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await open(page);
  const address = page.url();
  const add = page.getByRole("button", { name: /Stoneware mug$/ });
  await add.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 60));
  const before = await scrolled(page);
  expect(before).toBeGreaterThan(0);
  await add.click();
  await expect(drawer(page)).toBeVisible();
  await page.evaluate(() => history.back());
  await expect(drawer(page)).toBeHidden();
  expect(page.url()).toBe(address);
  expect(Math.abs((await scrolled(page)) - before)).toBeLessThanOrEqual(1);
});

test("leaves no step in the history when it is closed in another way", async ({ page }) => {
  await open(page);
  const steps = () => page.evaluate(() => history.state?.cartDrawer ?? null);
  await opener(page).click();
  await expect(drawer(page)).toBeVisible();
  expect(await steps()).toBe(true);
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  await expect.poll(steps).toBeNull();
});

test("a link in it leads on, and Back from there comes to the page and not to an empty step", async ({
  page,
}) => {
  await open(page, { checkout: { label: "Go to checkout", href: "#checkout" } });
  await opener(page).click();
  await page.getByRole("link", { name: "Go to checkout" }).click();
  await expect(drawer(page)).toBeHidden();
  await expect(page).toHaveURL(/#checkout$/);
  await page.evaluate(() => history.back());
  await expect(page).not.toHaveURL(/#checkout$/);
  expect(await page.evaluate(() => history.state?.cartDrawer ?? null)).toBeNull();
});

test("the focus goes to the title, and back to the button that opened it", async ({ page }) => {
  await open(page);
  await opener(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: /^Your cart/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(opener(page)).toBeFocused();
});

test("the focus goes back to the button also after a press with the pointer", async ({ page }) => {
  await open(page);
  await opener(page).click();
  await expect(drawer(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  await expect(opener(page)).toBeFocused();
  await expect(opener(page)).toHaveAttribute("aria-expanded", "false");
});

test("the drawer slides in, also the first time", async ({ page }) => {
  await open(page);
  // The place of the drawer, picture by picture, from the press on.
  const places = await page.evaluate(async () => {
    const seen: number[] = [];
    const button = [...document.querySelectorAll("button")].find((one) =>
      one.getAttribute("aria-label")?.startsWith("Cart, "),
    );
    button?.click();
    const end = performance.now() + 3000;
    while (performance.now() < end) {
      await new Promise((done) => requestAnimationFrame(done));
      const box = document.querySelector("[role=dialog]")?.getBoundingClientRect();
      if (box) seen.push(Math.round(box.left));
      if (seen.length > 3 && seen.at(-1) === seen.at(-2) && seen.at(-1) !== seen[0]) break;
    }
    return seen;
  });
  expect(new Set(places).size).toBeGreaterThan(3);
});

test("with thirty lines on a small phone the sum and the way to pay stay in view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const items = Array.from({ length: 30 }, (_, i) => ({
    ...{ id: `thing-${i}`, name: `Thing ${i + 1}`, quantity: 1, price: "3.50" },
  }));
  await open(page, { items });
  await page.evaluate(() => window.scrollTo(0, 40));
  await opener(page).click();
  const behind = await scrolled(page);
  const pay = page.getByRole("link", { name: "Go to checkout" });
  await expect(pay).toBeInViewport({ ratio: 1 });
  await expect(drawer(page)).toContainText("€105.00");
  const last = page.getByRole("button", { name: "Remove Thing 30" });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(pay).toBeInViewport({ ratio: 1 });
  // The lines scroll, and the page behind them doesn't.
  await page.mouse.move(200, 300);
  await page.mouse.wheel(0, 2000);
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  expect(Math.abs((await scrolled(page)) - behind)).toBeLessThanOrEqual(1);
});
