import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("dashboard-parts");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
};
const card = (page: Page, title: string) =>
  page.locator("[data-slot=dashboard-card]").filter({ hasText: new RegExp(`^${title}`) });
const boxes = (page: Page, titles: readonly string[]) =>
  Promise.all(titles.map((title) => box(card(page, title))));

test.use({ viewport: { width: 1280, height: 900 } });

test("fills each row to its end, with cards of one height", async ({ page }) => {
  await open(page, "Holes");
  const grid = await box(page.locator("[data-slot=dashboard-grid]"));
  const [one, two, three, four, five, six] = await boxes(page, [
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
  ]);
  if (!one || !two || !three || !four || !five || !six) throw new Error("A card is missing");
  // Three times four columns, and then eight and four.
  expect([two.y, three.y]).toEqual([one.y, one.y]);
  expect(Math.abs(one.height - two.height)).toBeLessThan(1);
  expect(five.y).toBe(four.y);
  expect(Math.abs(four.right - two.right)).toBeLessThan(2);
  // Three columns wide, and alone in the last row.
  for (const last of [three, five, six]) {
    expect(Math.abs(last.right - grid.right)).toBeLessThan(1);
  }
  expect(Math.abs(six.x - grid.x)).toBeLessThan(1);

  await page.getByRole("button", { name: "Take one out" }).click();
  // Six moves up beside Four, and the two of them share the twelfth column that nobody has.
  const [wide, small] = await boxes(page, ["Four", "Six"]);
  expect(small?.y).toBe(wide?.y);
  expect(Math.abs((small?.right ?? 0) - grid.right)).toBeLessThan(1);
});

test("lays itself out by its own width beside a sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await open(page, "InsideAShell");
  const rows = async () =>
    new Set(
      (await boxes(page, ["Jobs finished", "Days to finish", "Jobs reopened"])).map(({ y }) =>
        Math.round(y),
      ),
    ).size;
  expect(await rows()).toBe(2);
  await page.getByRole("button", { name: "Sidebar" }).click();
  expect(await rows()).toBe(1);
});

test("a refresh moves nothing, and its failure is said in the place of the time", async ({
  page,
}) => {
  await open(page, "Refreshing");
  const titles = ["Jobs finished", "Jobs by kind"];
  const before = await boxes(page, titles);
  await page.getByRole("button", { name: "Lose the connection" }).click();
  const refresh = page.getByRole("button", { name: "Refresh" });
  await expect(refresh).toHaveAttribute("aria-busy", "true");
  expect(await boxes(page, titles)).toEqual(before);
  const warning = page.locator("[data-slot=inline-message]");
  await expect(warning).toContainText("Could not be refreshed. Updated 14 minutes ago");
  expect(await boxes(page, titles)).toEqual(before);
  await expect(card(page, "Jobs finished")).toContainText("92");

  await refresh.focus();
  await page.keyboard.press("Enter");
  await expect(warning).toHaveCount(0);
  await expect(refresh).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "Up to date" })).toHaveCount(1);
});

test("a failed card is tried again by keyboard, and the focus stays in it", async ({ page }) => {
  await open(page, "OwnStates");
  await page.getByRole("button", { name: "Try again" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("23 orders to pack")).toBeVisible();
  await expect(page.getByRole("group", { name: "Orders" })).toBeFocused();
});

test("after a try for all, the focus is in front of the cards", async ({ page }) => {
  await open(page, "AllFailed");
  await expect(page.getByText("Could not be loaded", { exact: true })).toHaveCount(2);
  await page.getByRole("button", { name: "Try again" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Could not be loaded", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Figures" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Day" })).toBeFocused();
});

test("puts the action below the title where there is no room beside it", async ({ page }) => {
  await open(page, "OwnStates");
  const title = page.getByRole("heading", { name: /^Betriebskosten/ });
  const action = page.getByRole("button", { name: "Open the statement" });
  expect((await box(action)).y).toBeLessThan((await box(title)).bottom);
  await page.setViewportSize({ width: 320, height: 900 });
  expect((await box(action)).y).toBeGreaterThanOrEqual((await box(title)).bottom);
});

test("prints how old the figures are, and no controls", async ({ page }) => {
  await open(page, "Basic");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByText("Updated 2 minutes ago")).toBeVisible();
  for (const name of ["Refresh", "New job", "Week"]) {
    await expect(page.getByRole("button", { name })).toBeHidden();
  }
});
