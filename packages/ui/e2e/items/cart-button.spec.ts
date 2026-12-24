import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/cart-button.fixture");

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box;
}

test("no count makes it wider, and the badge stays over the button", async ({ page }) => {
  await openPage(page);
  const icon = button(page, "Icon");
  const before = [await boxOf(icon), await boxOf(button(page, "Label"))];
  await button(page, "More").click();
  await button(page, "More").click();
  const badge = icon.locator("[data-slot=cart-button-badge]");
  await expect(badge).toHaveAttribute("data-count", "99+");
  expect([await boxOf(icon), await boxOf(button(page, "Label"))]).toEqual(before);
  // Once it has stopped swelling.
  await expect.poll(() => badge.evaluate((el) => el.getAnimations().length)).toBe(0);
  const outer = await boxOf(icon);
  const inner = await boxOf(badge);
  expect(inner.x).toBeGreaterThanOrEqual(outer.x);
  expect(inner.y).toBeGreaterThanOrEqual(outer.y);
  expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
});

test("the total goes in a narrow container, and the name still says it", async ({ page }) => {
  await openPage(page);
  const [narrow, wide] = await button(page, "Cart, €147.00, 3 items").all();
  if (!narrow || !wide) throw new Error("There should be two.");
  await expect(narrow.getByText("€147.00")).toBeHidden();
  expect(await boxOf(narrow)).toMatchObject({ width: 40, height: 40 });
  await expect(wide.getByText("€147.00")).toBeVisible();
});

test("floating, it stands at the end of the window, above the bars there", async ({ page }) => {
  await openPage(page);
  const floating = button(page, "Floating");
  const size = page.viewportSize() ?? { width: 0, height: 0 };
  const gap = async () => {
    const box = await boxOf(floating);
    return { end: size.width - box.x - box.width, bottom: size.height - box.y - box.height };
  };
  expect(await gap()).toEqual({ end: 16, bottom: 16 });
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--glowyx-inset-bottom", "56px"),
  );
  expect(await gap()).toEqual({ end: 16, bottom: 72 });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  expect((await boxOf(floating)).x).toBe(16);
});
