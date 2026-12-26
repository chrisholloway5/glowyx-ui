import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/pay-button.fixture");

test("pays once for a double click, and keeps the focus until it is paid", async ({ page }) => {
  await openPage(page);
  await page.getByRole("button", { name: "Pay €64.90" }).dblclick();
  const paid = page.getByRole("button", { name: "Paid €64.90" });
  await expect(paid).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("paid")).toHaveText("1");
});

test("long words wrap inside the button", async ({ page }) => {
  await openPage(page);
  const button = page.getByRole("button", { name: /^Order now/ });
  const fits = await button.evaluate((element) => {
    const outer = element.getBoundingClientRect();
    const label = element.querySelector("[data-slot=pay-button-label]")?.getBoundingClientRect();
    if (!label) return false;
    return (
      outer.width === 160 &&
      label.left >= outer.left &&
      label.right <= outer.right &&
      label.top >= outer.top &&
      label.bottom <= outer.bottom
    );
  });
  expect(fits).toBe(true);
});

test("in large text on a small phone neither a word nor the sum is cut in two", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 700 });
  await openPage(page);
  // As in a section, where any word may break before it leaves the page.
  await page.addStyleTag({
    content: "html{font-size:200%} body{padding:0 32px;overflow-wrap:anywhere}",
  });
  const lines = await page
    .getByRole("button", { name: "Place order, €251.50" })
    .locator("[data-slot=pay-button-label]")
    .evaluate((label) => {
      const text = document.createTreeWalker(label, NodeFilter.SHOW_TEXT).nextNode() as Text;
      return ["Place", "order", "€251.50"].map((part) => {
        const range = document.createRange();
        range.setStart(text, text.data.indexOf(part));
        range.setEnd(text, text.data.indexOf(part) + part.length);
        return range.getClientRects().length;
      });
    });
  expect(lines).toEqual([1, 1, 1]);
});

test("a sum wider than the button takes a second line", { tag: "@engines" }, async ({ page }) => {
  await openPage(page);
  const label = page
    .getByRole("button", { name: /1,234,567,890/ })
    .locator("[data-slot=pay-button-label]");
  // The text itself: the box around it is no wider than its place, whatever runs out of it.
  const room = await label.evaluate((element) => {
    const text = document.createRange();
    text.selectNodeContents(element);
    const { left, right } = element.getBoundingClientRect();
    return Array.from(text.getClientRects()).every(
      (one) => one.left >= left - 1 && one.right <= right + 1,
    );
  });
  expect(room).toBe(true);
});
