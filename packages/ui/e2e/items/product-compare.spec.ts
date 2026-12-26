import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("product-compare");

const table = (page: Page) => page.getByRole("table", { name: "Lamps" });
const head = (page: Page, name: string) => page.getByRole("columnheader", { name });
const cell = (page: Page, name: string) => page.getByRole("cell", { name, exact: true });

async function box(part: Locator) {
  const found = await part.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
}

test("the names stay in sight below an app's bar", { tag: "@engines" }, async ({ page }) => {
  await open(page, "UnderBar");
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  await expect.poll(async () => Math.round((await box(head(page, "Bern"))).y)).toBe(50);
  await expect(cell(page, "Bern 1")).not.toBeInViewport();
});

test("with little room two products show, with each label above its values", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Narrow");
  await expect(cell(page, "Arlo 1")).toBeVisible();
  await expect(cell(page, "Bern 1")).toBeVisible();
  await expect(page.getByText("Cleo 1", { exact: true })).toBeHidden();
  const [label, first, second] = await Promise.all([
    box(page.getByRole("rowheader", { name: "Row 1", exact: true })),
    box(cell(page, "Arlo 1")),
    box(cell(page, "Bern 1")),
  ]);
  expect(first.y).toBeGreaterThanOrEqual(label.y + label.height - 1);
  expect(second.y).toBe(first.y);
  expect(Math.abs(second.width - first.width)).toBeLessThan(1);
  // Nothing scrolls sideways.
  expect(await table(page).evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(270);
});

test("a list over a column takes another product there", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Narrow");
  const list = page.getByRole("combobox", { name: "Product in column 1" });
  await list.selectOption("Cleo");
  await expect(cell(page, "Cleo 1")).toBeVisible();
  await expect(cell(page, "Bern 1")).toBeVisible();
  await expect(page.getByText("Arlo 1", { exact: true })).toBeHidden();
  // Wide enough for a name beside its arrow, though the cross needs room too.
  expect((await box(list)).width).toBeGreaterThanOrEqual(96);
  await page.getByRole("button", { name: "Remove Cleo" }).click();
  await expect(cell(page, "Bern 1")).toBeVisible();
  await expect(cell(page, "Arlo 1")).toBeVisible();
  await expect(page.getByRole("combobox")).toHaveCount(0);
});

test("two products need no lists", async ({ page }) => {
  await open(page, "Two");
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await expect(head(page, "Arlo").getByText("Arlo", { exact: true })).toBeVisible();
});

test("the labels stay while many products scroll sideways", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Many");
  const label = page.getByRole("rowheader", { name: "Row 1", exact: true });
  const before = await box(label);
  await cell(page, "Emil 1").scrollIntoViewIfNeeded();
  await expect(cell(page, "Emil 1")).toBeInViewport({ ratio: 1 });
  const after = await box(label);
  expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(1);
});

test("the labels take no more room with many products than with few", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Many");
  // Whatever they take stays covered while the products scroll below them.
  const label = await box(page.getByRole("rowheader", { name: "Row 1", exact: true }));
  expect(label.width).toBeLessThan(620 / 3);
});

test("the lists over the columns stay in them with large text", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Large");
  for (const [at, name] of ["Arlo", "Bern"].entries()) {
    const column = await box(head(page, name));
    const list = await box(page.getByRole("combobox", { name: `Product in column ${at + 1}` }));
    expect(list.x + list.width).toBeLessThanOrEqual(column.x + column.width);
  }
});

test("the focus goes on to the next cross", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Wide");
  await page.getByRole("button", { name: "Remove Cleo" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Remove Bern" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Remove Arlo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-slot=product-compare]")).toBeFocused();
});
