import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/data-table-columns.fixture");

const heads = (page: Page) =>
  page.getByRole("table", { name: "Rooms" }).getByRole("columnheader").allTextContents();
const alone = (page: Page) => page.locator("#alone");
const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};

test("changes the table while it stays open", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Columns" }).click();
  const list = page.getByRole("dialog", { name: "Columns" });
  await list.getByRole("checkbox", { name: "Floor" }).click();
  await list.getByText("Seats", { exact: true }).click();
  expect(await heads(page)).toEqual(["Number", "Price", "View"]);
  await expect(list).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
  await expect(page.getByRole("button", { name: "Columns, 2 hidden" })).toBeFocused();
});

test("a pin shows under the pointer and with the focus, and is never out of reach", async ({
  page,
}) => {
  await open(page);
  const pin = alone(page).getByRole("button", { name: "Pin Seats" });
  await expect(pin).toHaveCSS("opacity", "0");
  await alone(page).getByText("Seats", { exact: true }).hover();
  await expect(pin).toHaveCSS("opacity", "1");
  await page.mouse.move(0, 0);
  await expect(pin).toHaveCSS("opacity", "0");
  await pin.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(pin).toBeFocused();
  await expect(pin).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await page.getByRole("menuitemradio", { name: "To the end" }).click();
  await expect(alone(page).locator("output")).toHaveText("id floor price view seats");
  await expect(pin).toBeFocused();
});

test("a column that is dragged to another part is pinned there", async ({ page }) => {
  await open(page);
  const from = await box(alone(page).getByRole("button", { name: "Reorder Price" }));
  const to = await box(alone(page).getByRole("button", { name: "Reorder Number" }));
  const x = from.x + from.width / 2;
  await page.mouse.move(x, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, from.y - 10, { steps: 4 });
  await page.mouse.move(x, to.y + 2, { steps: 12 });
  await page.mouse.up();
  await expect(alone(page).locator("output")).toHaveText("price id floor seats view");
  await expect(
    alone(page)
      .getByRole("list", { name: "Pinned to the start" })
      .getByRole("checkbox", { name: "Price" }),
  ).toBeVisible();
});

test("the lines are as high as they say, with and without handles", async ({ page }) => {
  await open(page);
  const lines = alone(page).locator("[data-slot=data-table-columns-line]");
  for (const line of await lines.all()) {
    expect(Math.abs((await box(line)).height - 40)).toBeLessThanOrEqual(2);
  }
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });
  test("is a sheet from below that has room for it all", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Columns" }).click();
    const sheet = page.getByRole("dialog", { name: "Columns" });
    await expect(sheet).toBeVisible();
    await expect.poll(async () => Math.round((await box(sheet)).x)).toBeGreaterThanOrEqual(0);
    const wide = await sheet.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(wide).toBeLessThanOrEqual(0);
    await sheet.getByRole("checkbox", { name: "View" }).click();
    expect(await heads(page)).not.toContain("View");
  });
});
