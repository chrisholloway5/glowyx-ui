import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/pickup-picker.fixture");
const part = (page: Page, name: string) => page.locator(`[data-slot=pickup-picker-${name}]`);
const radio = (page: Page, name: RegExp) => page.getByRole("radio", { name });
const pin = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("a press anywhere on a row chooses it, but not one on its hours", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  const row = part(page, "item").first();
  const hours = row.getByRole("button", { name: /Opening hours/ });
  await hours.click();
  await expect(row.getByRole("table")).toBeVisible();
  await expect(radio(page, /^Place 0 ?,/)).not.toBeChecked();
  const box = await row.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  await page.mouse.click(box.x + box.width - 6, box.y + 6);
  await expect(radio(page, /^Place 0 ?,/)).toBeChecked();
});

test("a press on the words of a row chooses it too, and a link in it is followed", async ({
  page,
}) => {
  await openPage(page);
  const press = async (name: string, place: number) => {
    // By its place: the surface of the radio lies over what is seen there.
    const box = await part(page, name).nth(place).boundingBox();
    if (!box) throw new Error("It isn't drawn.");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  };
  for (const [i, name] of ["name", "distance", "address"].entries()) {
    const place = [0, 2, 3][i] ?? 0;
    await press(name, place);
    await expect(radio(page, new RegExp(`^Place ${place} ?,`))).toBeChecked();
  }
  // With hours in the row, and without.
  for (const place of [2, 3]) {
    await page.getByRole("link", { name: `Way to Place ${place}` }).click();
    expect(await page.evaluate(() => location.hash)).toBe(`#way-p${place}`);
  }
});

test("the arrows pass by a place without stock", async ({ page }) => {
  await openPage(page);
  await radio(page, /^Place 0 ?,/).focus();
  await page.keyboard.press("ArrowDown");
  await expect(radio(page, /^Place 2 ?,/)).toBeChecked();
});

test("a choice on the map scrolls the list, and neither the page nor the focus", async ({
  page,
}) => {
  await openPage(page);
  const list = part(page, "list");
  const map = part(page, "map");
  const [left, right] = [await list.boundingBox(), await map.boundingBox()];
  expect(right?.x).toBeGreaterThan((left?.x ?? 0) + (left?.width ?? 0));
  await pin(page, "Pin Place 11").click();
  await expect(radio(page, /^Place 11 ?,/)).toBeInViewport();
  expect(await list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(pin(page, "Pin Place 11")).toBeFocused();
});

test("Skip the map is seen with the focus on it, and leads past the pins", async ({ page }) => {
  await openPage(page);
  const skip = page.getByRole("button", { name: "Skip the map" });
  expect((await skip.boundingBox())?.width).toBeLessThan(2);
  await page.keyboard.press("Tab");
  await skip.focus();
  expect((await skip.boundingBox())?.width).toBeGreaterThan(40);
  await page.keyboard.press("Enter");
  await expect(part(page, "map-end")).toBeFocused();
  await page.keyboard.press("Tab");
  const place = await page.evaluate(
    () => document.activeElement?.closest("[data-slot=pickup-picker-map]") ?? null,
  );
  expect(place).toBeNull();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("shows the list or the map, and what was chosen on it", async ({ page }) => {
    await openPage(page);
    await expect(part(page, "list")).toBeVisible();
    await expect(part(page, "map")).toBeHidden();
    await page.getByRole("radio", { name: "Map" }).click();
    await expect(part(page, "list")).toBeHidden();
    await pin(page, "Pin Place 3").click();
    await expect(part(page, "chosen")).toContainText("Place 3");
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(320);
  });
});
