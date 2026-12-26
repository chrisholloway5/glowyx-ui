import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

test.use({ locale: "en-IE", timezoneId: "Europe/Dublin" });

const openPage = fixture("../items/delivery-estimate.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It isn't there.");
  return found;
};

const ofProduct = (page: Page) => ({
  product: page.locator("#product"),
  place: page.locator("#product").getByRole("button", { name: /^Deliver to/ }),
  form: page.getByRole("dialog", { name: "Where to deliver" }),
  postcode: page.getByRole("textbox", { name: "Postcode" }),
});

test("the place opens a form with the focus in its field, and Escape gives it back", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const { place, form, postcode } = ofProduct(page);
  for (const key of ["Enter", "Space"]) {
    await place.focus();
    await page.keyboard.press(key);
    await expect(postcode).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(form).toBeHidden();
    await expect(place).toBeFocused();
  }
});

test("a postcode is sent with Enter, and nothing of the form around it is", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const { product, place, form, postcode } = ofProduct(page);
  await expect(place).toHaveAccessibleName("Deliver to 1010 Vienna, change");
  await place.click();
  await postcode.fill("6900");
  await page.keyboard.press("Enter");
  await expect(form).toBeHidden();
  await expect(place).toBeFocused();
  await expect(place).toHaveAccessibleName("Deliver to 6900, change");
  await expect(product.getByRole("status").first()).toHaveText("Arrives Monday, 11 January");
  await expect(product.getByText("Sent 0")).toBeVisible();

  await place.click();
  await expect(postcode).toHaveValue("6900");
});

test("a postcode that isn't one, and one that nobody knows, are said at the field", async ({
  page,
}) => {
  await openPage(page);
  const { product, place, form, postcode } = ofProduct(page);
  await place.click();
  await postcode.fill("12");
  await page.keyboard.press("Enter");
  await expect(postcode).toHaveAccessibleDescription("Four digits, please.");
  await expect(postcode).toBeFocused();
  await postcode.fill("9999");
  await form.getByRole("button", { name: "Show the day" }).click();
  await expect(postcode).toHaveAccessibleDescription("We don't know this postcode.");
  await expect(postcode).toHaveAttribute("aria-invalid", "true");
  await expect(product.getByText("Sent 0")).toBeVisible();
});

test("the time left is counted by the minute, and is over once", {
  tag: "@engines",
}, async ({ page }) => {
  await page.clock.install({ time: "2027-01-04T09:57:30Z" });
  await openPage(page);
  const line = page.locator("#counting");
  await expect(line).toContainText("Arrives tomorrow, 5 January");
  await expect(line).toContainText("Order within 2 mins");
  await page.clock.runFor(60_000);
  await expect(line).toContainText("Order within 1 min");
  // The page sleeps, and wakes after the end.
  await page.clock.fastForward("30:00");
  await expect(line).not.toContainText("tomorrow, 5 January Order");
  await expect(line).toContainText("Asked 1");
  await page.clock.runFor(2000);
  await expect(line).toContainText("Arrives Thursday, 7 January");
  await expect(line).toContainText("Order by Wednesday 10:00");
  await expect(line).toContainText("Asked 1");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`long words and large numbers fit into 220 pixels, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openPage(page, { dir });
    const outer = await box(page.locator("#narrow"));
    for (const part of await page.locator("#narrow [data-slot]").all()) {
      const inner = await part.boundingBox();
      // What only a screen reader reads is one pixel wide.
      if (!inner || inner.width <= 1) continue;
      expect(inner.x).toBeGreaterThanOrEqual(outer.x - 0.5);
      expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
    }
    expect(
      await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      }),
    ).toBe(0);
  });
}
