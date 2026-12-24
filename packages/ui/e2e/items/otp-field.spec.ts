import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/otp-field.fixture");

const boxes = (page: Page, name: string) => page.getByRole("group", { name }).locator("input");

test("typing fills the boxes and a second try starts over", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await boxes(page, "Checked").first().click();
  await page.keyboard.type("111111");
  await expect(page.locator("output")).toHaveText("111111");
  await page.keyboard.type("111112");
  await expect(page.locator("output")).toHaveText("111111 111112");
  await expect(boxes(page, "Checked").last()).toHaveValue("2");
});

test("text that arrives at once, as from a message, fills every box", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await boxes(page, "Checked").first().focus();
  await page.keyboard.insertText("482915");
  await expect(page.locator("output")).toHaveText("482915");
  // The code is wrong from now on, and what typed it must not count as the next try.
  await expect(boxes(page, "Checked").last()).toHaveValue("5");
  await expect(boxes(page, "Checked").first()).toHaveValue("4");
});

test("a phone's keyboard, which names no keys, can type the last digit again after an error", async ({
  page,
}) => {
  await open(page);
  await boxes(page, "Checked").first().click();
  for (const digit of "234561") await page.keyboard.insertText(digit);
  await expect(page.locator("output")).toHaveText("234561");
  for (const digit of "123456") await page.keyboard.insertText(digit);
  await expect(page.locator("output")).toHaveText("234561 123456");
});

test("runs from left to right on a right-to-left page, with the arrow keys", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const all = boxes(page, "Large");
  await all.first().click();
  await page.keyboard.type("12");
  await expect(all.nth(2)).toBeFocused();
  const [first, second] = [await all.nth(0).boundingBox(), await all.nth(1).boundingBox()];
  expect(first?.x).toBeLessThan(second?.x ?? 0);
  await page.keyboard.press("ArrowLeft");
  await expect(all.nth(1)).toBeFocused();
});

test.describe("on a narrow phone", () => {
  test.use({ viewport: { width: 320, height: 700 } });

  test("every box is on the page, and each field in one row", async ({ page }) => {
    await open(page);
    for (const name of ["Checked", "Eight"]) {
      const rects = await boxes(page, name).evaluateAll((inputs) =>
        inputs.map((input) => input.getBoundingClientRect().toJSON()),
      );
      expect(new Set(rects.map(({ top }) => Math.round(top))).size, name).toBe(1);
      expect(Math.min(...rects.map(({ width }) => width)), name).toBeGreaterThanOrEqual(28);
    }
    const [scrollWidth, clientWidth] = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      return [scrollWidth, clientWidth] as const;
    });
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
});
