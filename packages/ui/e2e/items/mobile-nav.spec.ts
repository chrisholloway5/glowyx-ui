import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("mobile-nav");

const menu = (page: Page) => page.getByRole("button", { name: "Menu" });
const content = (page: Page) => page.locator("[data-slot=mobile-nav-content]");
const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

test.use({ viewport: { width: 390, height: 700 } });

test("a wider window closes it, and the page scrolls again", async ({ page }) => {
  await open(page, "Side");
  await menu(page).click();
  await expect(content(page)).toBeVisible();
  await page.setViewportSize({ width: 900, height: 390 });
  await expect(content(page)).toHaveCount(0);
  await expect(menu(page)).toBeHidden();
  await page.mouse.move(450, 200);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => scrollY(page)).toBeGreaterThan(100);
});

for (const name of ["Side", "Full", "Top", "Drill", "TopDrill", "Back"]) {
  test(`a link to a section lands on it: ${name}`, async ({ page }) => {
    await open(page, name);
    await menu(page).click();
    await page.getByRole("link", { name: "Prices" }).click();
    await expect(content(page)).toHaveCount(0);
    const heading = page.getByRole("heading", { name: "Prices" });
    await expect(heading).toBeInViewport();
    // It stays there: nothing takes the focus, and the page with it, back to the button.
    await page.waitForTimeout(400);
    await expect(heading).toBeInViewport();
    expect(new URL(page.url()).hash).toBe("#prices");
    // A second time the address is the same already.
    await page.evaluate(() => window.scrollTo(0, 0));
    await menu(page).click();
    await page.getByRole("link", { name: "Prices" }).click();
    await expect(heading).toBeInViewport();
  });
}

test("leaves the focus in a new page that has taken it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "App");
  await menu(page).click();
  await page.getByRole("link", { name: "Orders" }).click();
  await expect(content(page)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Your orders" })).toBeFocused();
});

test("drill gives the focus back to the entry it came from", async ({ page }) => {
  await open(page, "Drill");
  await menu(page).click();
  await page.getByRole("button", { name: "Shop", exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: "Back to Main" })).toBeFocused();
  await page.getByRole("button", { name: "Lamps" }).press("Enter");
  await expect(page.getByRole("link", { name: "Table lamps" })).toBeInViewport();
  await page.getByRole("button", { name: "Back to Shop" }).press("Enter");
  await expect(page.getByRole("button", { name: "Lamps" })).toBeFocused();
  await page.getByRole("button", { name: "Back to Main" }).press("Enter");
  await expect(page.getByRole("button", { name: "Shop", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(content(page)).toHaveCount(0);
  await expect(menu(page)).toBeFocused();
});

test("the branch of the current page is open", async ({ page }) => {
  await open(page, "Current");
  await menu(page).click();
  const link = page.getByRole("link", { name: "Table lamps" });
  await expect(link).toBeInViewport();
  await expect(link).toHaveAttribute("aria-current", "page");
});

for (const name of ["Side", "Full", "Top", "Drill", "TopDrill"]) {
  test(`the footer stays in view with text at 200%: ${name}`, async ({ page }) => {
    await open(page, name);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    await menu(page).click();
    const button = page.getByRole("button", { name: /Book a journey/ });
    await expect(button).toBeInViewport({ ratio: 1 });
    await page.getByRole("link", { name: "Page 11" }).scrollIntoViewIfNeeded();
    await expect(page.getByRole("link", { name: "Page 11" })).toBeInViewport({ ratio: 0.9 });
    await expect(button).toBeInViewport({ ratio: 1 });
    const inner = await content(page).evaluate((el) => [el.scrollWidth, el.clientWidth]);
    expect(inner[0]).toBeLessThanOrEqual(inner[1] as number);
  });
}

test("a link that looks like a button breaks in the footer too", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Linked");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await menu(page).click();
  const link = page.getByRole("link", { name: "Book a journey" });
  await expect(link).toBeInViewport({ ratio: 1 });
  const [needed, there] = await link.evaluate((el) => [el.scrollWidth, el.clientWidth]);
  expect(needed).toBeLessThanOrEqual(there as number);
});

test("the browser's Back closes it and stays on the page", async ({ page }) => {
  await open(page, "Back");
  const address = page.url();
  await menu(page).click();
  await expect(content(page)).toBeVisible();
  await page.goBack();
  await expect(content(page)).toHaveCount(0);
  expect(page.url()).toBe(address);
});

test("below the header Tab leaves it into the page and closes it", async ({ page }) => {
  await open(page, "Top");
  await menu(page).click();
  await page.getByRole("button", { name: /Book a journey/ }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "After" })).toBeFocused();
  await expect(menu(page)).toHaveAttribute("aria-expanded", "false");
});

test("right to left it comes from the left", async ({ page }) => {
  await open(page, "RightToLeft", { dir: "rtl" });
  await menu(page).click();
  await expect
    .poll(() => content(page).evaluate((el) => Math.round(el.getBoundingClientRect().left)))
    .toBe(0);
});

for (const name of ["Current", "CurrentDrill"]) {
  test(`in forced colours the current row starts where the others do: ${name}`, async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await open(page, name);
    await menu(page).click();
    await expect(page.getByRole("link", { name: "Table lamps" })).toBeInViewport();
    // Both at once, for they may still slide.
    const starts = await page
      .getByRole("link", { name: /^(Table|Floor) lamps$/ })
      .locator("[data-slot$=-text]")
      .evaluateAll((texts) => texts.map((text) => text.getBoundingClientRect().left));
    expect(starts).toHaveLength(2);
    expect(starts[0]).toBe(starts[1]);
  });
}
