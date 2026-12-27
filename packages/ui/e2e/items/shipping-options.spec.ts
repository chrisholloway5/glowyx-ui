import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/shipping-options.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It isn't there.");
  return found;
};

test("a press anywhere on an option chooses it, and the form gets it once", async ({ page }) => {
  await openPage(page);
  const form = page.locator("#delivery");
  await form.getByText("€9.90").click();
  await expect(form.getByRole("radio", { name: /Express/ })).toBeChecked();
  await form.getByText("Standard").click();
  await expect(form.getByRole("radio", { name: /Standard/ })).toBeChecked();
  await form.getByRole("button", { name: "Send" }).click();
  await expect(form.locator("output")).toHaveText("way=standard");
});

test("what belongs to an option opens below it, and nothing above moves", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const collect = page.getByRole("radio", { name: /two hours/ });
  const above = page.getByRole("radio", { name: /Standard/ }).first();
  const before = [await box(above), await box(collect)];
  await collect.click();
  const field = page.getByRole("textbox", { name: "Who collects it" });
  await expect(field).toBeVisible();
  expect([await box(above), await box(collect)]).toEqual(before);
  expect((await box(field)).y).toBeGreaterThan(before[1]?.y ?? 0);
  // Closed, it is gone, and no key gets there.
  await above.click();
  await expect(field).toHaveCount(0);
});

test("presses and arrow keys in what belongs to an option stay there", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  const collect = page.getByRole("radio", { name: /two hours/ });
  await page
    .getByRole("radio", { name: /Express/ })
    .first()
    .focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(collect).toBeChecked();
  // The arrows chose it, and the focus stays on it.
  await expect(collect).toBeFocused();

  await page.keyboard.press("Tab");
  const field = page.getByRole("textbox", { name: "Who collects it" });
  await expect(field).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowDown");
  await expect(field).toBeFocused();

  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Harbour" })).toBeChecked();
  await page.getByText("Bring your order number.").click();
  await expect(collect).toBeChecked();
  await expect(collect).not.toBeFocused();
});

test("rows share one line, and the chosen one's border lies on top", async ({ page }) => {
  await openPage(page);
  const rows = page.locator("#delivery [data-slot=choice-card]");
  const [first, second] = [await box(rows.nth(0)), await box(rows.nth(1))];
  expect(second.y).toBeCloseTo(first.y + first.height - 1, 1);
  await expect(rows.nth(0)).toHaveCSS("border-bottom-left-radius", "0px");
  await expect(rows.nth(1)).toHaveCSS("border-top-left-radius", "0px");
  await expect(rows.nth(1)).toHaveCSS("border-bottom-left-radius", "0px");
  await expect(rows.nth(2)).not.toHaveCSS("border-bottom-left-radius", "0px");
  await rows.nth(0).click();
  await expect(rows.nth(0)).toHaveCSS("z-index", "1");
  await expect(rows.nth(1)).toHaveCSS("z-index", "auto");
});

test("the focus goes from a failed list to the options that come", { tag: "@engines" }, async ({
  page,
}) => {
  await openPage(page);
  await page.getByRole("button", { name: "Try again" }).focus();
  await page.keyboard.press("Enter");
  const group = page.getByRole("radiogroup", { name: "Address" });
  await expect(group.getByRole("radio").first()).toBeFocused();
  await page.keyboard.press("Space");
  await expect(group.getByRole("radio", { name: /Express/ })).toBeChecked();

  await page.getByRole("button", { name: "Move" }).click();
  await expect(
    page.getByText("Express isn't available any more. Please choose again.").first(),
  ).toBeVisible();
  await expect(group.getByRole("radio", { checked: true })).toHaveCount(0);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`long words and large numbers fit into 220 pixels, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openPage(page, { dir });
    const cards = page.locator("#narrow [data-slot=choice-card]");
    for (const card of await cards.all()) {
      const outer = await box(card);
      expect(outer.width).toBeLessThanOrEqual(220);
      for (const text of await card.locator("bdi, span, div, del, ins").all()) {
        const inner = await text.boundingBox();
        // What only a screen reader reads is one pixel wide.
        if (!inner || inner.width <= 1) continue;
        expect(inner.x).toBeGreaterThanOrEqual(outer.x - 0.5);
        expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
      }
    }
    expect(
      await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      }),
    ).toBe(0);
  });
}

test("from right to left the day stands over the name, beside the button", async ({ page }) => {
  await openPage(page, { dir: "rtl" });
  const card = page.locator("#delivery [data-slot=choice-card]").first();
  const [day, title, radio] = [
    await box(card.getByText("Tue, 5 Jan")),
    await box(card.getByText("Express")),
    await box(card.getByRole("radio")),
  ];
  const end = (part: { x: number; width: number }) => part.x + part.width;
  expect(end(day)).toBeLessThanOrEqual(radio.x);
  expect(radio.x - end(day)).toBeLessThan(20);
  expect(end(title)).toBeGreaterThanOrEqual(end(day) - 1);
});
