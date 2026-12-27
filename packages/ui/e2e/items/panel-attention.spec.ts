import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "panel-attention", show: "block" };
const rows = (page: Page) =>
  page.getByRole("list", { name: "Needs you now" }).locator(":scope > li");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

const some = (count: number) =>
  Array.from({ length: count }, (_, at) => ({
    id: `i${at}`,
    title: `Order ${1180 + at} leaves at noon and isn't packed`,
    since: `2026-06-18T0${at % 8}:10:00Z`,
    urgency: "now",
    href: `#order-${at}`,
    objects: [{ label: `Box ${at}` }],
  }));

test("a handled row keeps its place, and the focus goes on to the next one", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await openPiece(page, show);
  const second = rows(page).nth(1);
  const before = await second.boundingBox();
  await button(page, "Send a reminder about bike 14").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Undo: Bike 14 was due back yesterday at 18:00")).toBeVisible();
  await expect(second).toBeFocused();
  expect(await second.boundingBox()).toEqual(before);
  // A key that is held down or pressed again does nothing to the next one.
  await page.keyboard.press("Enter");
  await expect(second.getByRole("button", { name: /Ask for another card/ })).toBeEnabled();
  await expect(rows(page)).toHaveCount(6);
});

test("a handled row leaves only when the pointer has left the list", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-06-18T08:40:00Z") });
  await page.setViewportSize({ width: 1100, height: 800 });
  await openPiece(page, show);
  await button(page, "Send a reminder about bike 14").click();
  await page.clock.runFor(1000);
  const undo = button(page, "Undo: Bike 14 was due back yesterday at 18:00");
  await expect(undo).toBeVisible();
  await page.clock.runFor(30_000);
  await expect(undo).toBeVisible();
  await page.mouse.move(5, 790);
  await page.clock.runFor(9000);
  await expect(undo).toHaveCount(0);
  // It can still be taken back, from below the list.
  await button(page, "You handled 1").click();
  await undo.click();
  await page.clock.runFor(1000);
  await expect(rows(page).first()).toContainText("Bike 14");
  await expect(rows(page).first()).toContainText("Now");
});

test("a row is put off from its menu, by keys", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await openPiece(page, show);
  await button(page, "More for: Bike 14 was due back yesterday at 18:00").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "In an hour" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(rows(page).first()).toContainText("Until Friday 8:00 AM");
  await expect(rows(page).nth(1)).toBeFocused();
});

test("on a phone the next step is as wide as the row and high enough for a finger", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  const row = await rows(page).first().boundingBox();
  const step = await button(page, "Send a reminder about bike 14").boundingBox();
  expect(step?.height).toBeGreaterThanOrEqual(44);
  expect(step?.width).toBeGreaterThan((row?.width ?? 999) - 20);
});

test("rows of any length stay in the panel", async ({ page }) => {
  for (const width of [320, 700, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await openPiece(page, show, { props: { items: some(12), all: null } });
    await expect(rows(page)).toHaveCount(5);
    await expect(page.getByText("7 more")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  }
});
