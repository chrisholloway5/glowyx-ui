import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/data-table-bulk-bar.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};
const tick = (page: Page, name: string) => page.getByRole("checkbox", { name, exact: true });
const bar = (page: Page, name: string) => page.getByRole("toolbar", { name: `For ${name}` });

for (const dir of ["ltr", "rtl"] as const) {
  test(`lies exactly over the header, but for its checkbox, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const root = page.locator("#over");
    const head = root.locator("thead");
    const before = [await box(head), await box(root)];
    // The strip takes no room of its own, also not a second gap.
    const [text, table] = [await box(root.locator("p")), await box(root.locator("table"))];
    expect(Math.round(table.y - text.y - text.height)).toBe(20);

    await tick(page, "over 1").click();
    await expect(bar(page, "over")).toBeVisible();
    expect([await box(head), await box(root)]).toEqual(before);
    const over = await box(bar(page, "over"));
    const own = before[0] as typeof over;
    expect(over.y).toBeCloseTo(own.y, 0);
    expect(over.height).toBeCloseTo(own.height, 0);
    const cell = await box(head.locator("th").first());
    expect(over.width + cell.width).toBeCloseTo(own.width, 0);
    // Not under the bar: a press reaches it.
    await tick(page, "over, this page").click();
    await expect(bar(page, "over")).toContainText("25 selected");
  });
}

test("sticks with a sticky header", async ({ page }) => {
  await open(page);
  await tick(page, "over 1").click();
  await expect(bar(page, "over")).toBeVisible();
  await page.evaluate(() => scrollTo(0, 300));
  const head = page.locator("#over thead");
  await expect.poll(async () => Math.round((await box(head)).y)).toBe(0);
  expect(Math.round((await box(bar(page, "over"))).y)).toBe(0);
  // Also when it is laid anew while it is stuck.
  await page.setViewportSize({ width: 900, height: 600 });
  await expect.poll(async () => Math.round((await box(bar(page, "over"))).width)).toBeLessThan(900);
  expect(Math.round((await box(bar(page, "over"))).y)).toBe(0);
});

test("steps aside while somebody tabs through the header", async ({ page }) => {
  await open(page);
  await tick(page, "over 1").click();
  await expect(bar(page, "over")).toBeVisible();
  const strip = page.locator("[data-slot=data-table-bulk-bar-strip]");
  await tick(page, "over, this page").focus();
  await expect(strip).toHaveCSS("opacity", "1");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Sort over" })).toBeFocused();
  await expect(strip).toHaveCSS("opacity", "0");
  await page.keyboard.press("Tab");
  await expect(strip).toHaveCSS("opacity", "1");
});

test("the floating one stands above a sticky line of pages", async ({ page }) => {
  await open(page);
  await page.locator("#foot").evaluate((el) => el.scrollIntoView());
  await tick(page, "foot 1").click();
  await expect(bar(page, "foot")).toBeVisible();
  const line = page.getByRole("navigation", { name: "Pages of foot" });
  await expect
    .poll(async () => {
      const over = await box(bar(page, "foot"));
      return over.y + over.height < (await box(line)).y;
    })
    .toBe(true);
});
