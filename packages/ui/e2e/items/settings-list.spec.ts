import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/settings-list.fixture", "body{margin:0}");

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return found;
}

const row = (page: Page, text: string) =>
  page.locator("[data-slot=settings-row]").filter({ hasText: text });
const toggle = (page: Page) => page.getByRole("switch", { name: "Quiet hours" });
const address = (page: Page) => page.getByRole("textbox", { name: "Address" });

for (const dir of ["ltr", "rtl"] as const) {
  test(`a wide control moves below its label in a narrow row and a switch stays, ${dir}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await open(page, { dir });
    const label = page.getByText("Address", { exact: true });
    const wide = await box(address(page));
    const words = await box(label);
    expect(wide.y).toBeLessThan(words.y);
    expect(wide.x > words.x).toBe(dir === "ltr");

    await page.setViewportSize({ width: 320, height: 600 });
    expect((await box(address(page))).y).toBeGreaterThan((await box(label)).y + 10);
    const quiet = await box(page.getByText("Quiet hours", { exact: true }));
    expect((await box(toggle(page))).x > quiet.x).toBe(dir === "ltr");
    expect((await box(toggle(page))).y).toBeLessThan(quiet.y + 40);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

test("no line stands above the first row that shows", async ({ page }) => {
  await open(page);
  await expect(row(page, "Quiet hours")).toHaveCSS("border-top-width", "0px");
  await expect(row(page, "Address")).toHaveCSS("border-top-width", "1px");
});

test("the label works the switch, and the space beside it doesn't", async ({ page }) => {
  await open(page);
  await page.getByText("Quiet hours", { exact: true }).click();
  await expect(toggle(page)).toBeChecked();
  const { x, y, width } = await box(row(page, "Quiet hours"));
  await page.mouse.click(x + width / 2, y + 20);
  await expect(toggle(page)).toBeChecked();
});

test("a switch stays where it is while its details open and close", async ({ page }) => {
  await open(page);
  const before = await box(toggle(page));
  await toggle(page).click();
  await expect(page.getByRole("textbox", { name: "From" })).toBeVisible();
  await expect(page.getByRole("status").first()).toHaveText("More settings below.");
  await expect(toggle(page)).toBeFocused();
  expect(await box(toggle(page))).toEqual(before);
  await toggle(page).click();
  await expect(page.getByRole("textbox", { name: "From" })).toHaveCount(0);
  expect(await box(toggle(page))).toEqual(before);
});

test("a row that is a button can be pressed anywhere", async ({ page }) => {
  await open(page);
  const { x, y, width, height } = await box(row(page, "Members"));
  await page.mouse.click(x + 12, y + 12);
  await page.mouse.click(x + width - 12, y + height - 12);
  await page.getByRole("button", { name: "Members" }).press("Enter");
  await expect(page.locator("output")).toHaveText("3");
});

test("a long word breaks, and nothing makes a box without padding scroll", async ({ page }) => {
  await open(page);
  const widths = await page
    .locator("#narrow")
    .evaluate((element) => [element.scrollWidth, element.clientWidth]);
  expect(widths[0]).toBe(widths[1]);
});

test("a control with a long value leaves the label its half of the row", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await open(page);
  const label = await box(page.getByText("Country", { exact: true }));
  const country = await box(page.getByRole("combobox", { name: "Country" }));
  expect(country.x).toBeGreaterThan(label.x + label.width);
  expect(country.width).toBeLessThan(400);
});
