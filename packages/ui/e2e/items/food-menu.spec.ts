import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const tag = "@engines";
const show = { id: "food-menu", show: "block" };

const row = (page: Page) => page.getByRole("navigation", { name: "On the menu" });
const marked = (page: Page) => row(page).locator("[aria-current=location]");
const plus = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^Add (one more )?${name}`) });

async function open(page: Page, width: number, height: number, props = {}) {
  await page.setViewportSize({ width, height });
  await openPiece(page, show, { props });
}

test("marks the course one reads, and moves the row but not the page", { tag }, async ({
  page,
}) => {
  await open(page, 390, 700);
  await page.locator("#bowls").evaluate((el) => {
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 60);
  });
  await expect(marked(page)).toHaveText("Bowls");
  await expect(marked(page)).toBeInViewport();
  const at = await page.evaluate(() => window.scrollY);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.scrollY)).toBe(at);
  const link = await marked(page).boundingBox();
  expect(link?.x).toBeGreaterThanOrEqual(0);
  expect((link?.x ?? 0) + (link?.width ?? 0)).toBeLessThanOrEqual(390);
});

test("a press on a course leads to it, below the row that sticks", { tag }, async ({ page }) => {
  await open(page, 390, 700);
  await row(page).getByRole("link", { name: "Bowls" }).click();
  await expect(marked(page)).toHaveText("Bowls");
  const heading = page.getByRole("heading", { name: "Bowls" });
  await expect(heading).toBeInViewport();
  await expect
    .poll(async () => {
      const top = (await heading.boundingBox())?.y ?? 0;
      const { y = 0, height = 0 } = (await row(page).boundingBox()) ?? {};
      return y === 0 && top >= y + height && top < 200;
    })
    .toBe(true);
});

test("nothing moves when a dish goes into the order, on a phone and beside it", { tag }, async ({
  page,
}) => {
  for (const [width, height] of [
    [390, 700],
    [1280, 800],
  ] as const) {
    await open(page, width, height);
    const button = plus(page, "Rice from the pan");
    await button.scrollIntoViewIfNeeded();
    const before = await button.boundingBox();
    await button.click();
    await expect(button).toHaveText("1");
    expect(await button.boundingBox()).toEqual(before);
  }
});

test("has the order at the foot of a phone, with the sum in its name", { tag }, async ({
  page,
}) => {
  await open(page, 390, 700);
  await plus(page, "Lentil soup").click();
  await plus(page, "Lentil soup").click();
  const bar = page.getByRole("button", { name: "View order, 2, €15.90" });
  await expect(bar).toBeInViewport();
  await bar.click();
  const drawer = page.getByRole("dialog", { name: "Your order" });
  await expect(drawer.getByText("€24.10 more, and delivery is free")).toBeHidden();
  await drawer.getByRole("button", { name: "One fewer Lentil soup" }).click();
  await expect(drawer.getByText("€8.50 more until we deliver")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "View order, 1, €9.40" })).toBeFocused();
});

test("the last dish can be put back on a phone, whose order stays open", { tag }, async ({
  page,
}) => {
  await open(page, 390, 700);
  await plus(page, "Lentil soup").click();
  await page.getByRole("button", { name: /^View order/ }).click();
  const drawer = page.getByRole("dialog", { name: "Your order" });
  await drawer.getByRole("button", { name: "Take Lentil soup out" }).click();
  await drawer.getByRole("button", { name: "Put it back" }).click();
  await expect(drawer.getByRole("button", { name: "Take Lentil soup out" })).toBeVisible();
  await drawer.getByRole("button", { name: "Take Lentil soup out" }).click();
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^View order/ })).toHaveCount(0);
  await plus(page, "Lentil soup").click();
  await expect(page.getByRole("button", { name: /^View order/ })).toBeVisible();
});

test("lunch ends while the page is open, and the order says so", { tag }, async ({ page }) => {
  await page.clock.install({ time: new Date("2026-10-09T14:28:30+01:00") });
  await open(page, 1280, 800, { at: null });
  await expect(page.getByText("Open until 22:00")).toBeVisible();
  await plus(page, "Plate of the day").click();
  await plus(page, "Rice from the pan").click();
  await expect(page.getByText("€24.20", { exact: true })).toBeVisible();
  await page.clock.runFor(120_000);
  await expect(plus(page, "Plate of the day")).toHaveCount(0);
  await expect(page.getByText(/Only from 11:30 to 14:30\. It isn't in the sum/)).toBeVisible();
  await expect(page.getByText("€14.40", { exact: true })).toBeVisible();
});

test("leaves the words room beside the pictures with large text", { tag }, async ({ page }) => {
  await open(page, 390, 800);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const words = page.getByRole("heading", { name: "Leaves and tomatoes" });
  expect((await words.boundingBox())?.width).toBeGreaterThan(170);
});

test("keeps the filter's answer beside the courses, and finds by a word", { tag }, async ({
  page,
}) => {
  await open(page, 390, 800);
  await page.getByRole("button", { name: "Allergens and diets" }).click();
  await page.getByText("Nuts", { exact: true }).click();
  await expect(page.getByText(/Carrots from the embers \(nuts\)/)).toBeVisible();
  await expect(page.getByText("17 of 20 dishes fit.", { exact: false })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search the menu" }).fill("cinnamon");
  await expect(page.getByRole("heading", { name: "Oranges with cinnamon" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lentil soup" })).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Search the menu" }).fill("fondue");
  await expect(page.getByText("Nothing on the menu is called “fondue”.")).toBeVisible();
});

test("can be read without scripts, with the telephone", { tag }, async ({ browser, page }) => {
  await open(page, 390, 800);
  const plain = await withoutScripts(browser, page);
  await expect(plain.getByText("To order, ring us:")).toBeVisible();
  await expect(plain.getByText("Contains eggs, sesame")).toBeVisible();
  await expect(plain.getByRole("button")).toHaveCount(0);
  await plain.context().close();
});
