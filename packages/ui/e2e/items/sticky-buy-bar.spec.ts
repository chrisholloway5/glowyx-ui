import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/sticky-buy-bar.fixture");
test.use({ viewport: { width: 320, height: 640 } });

const scrollTo = (page: Page, y: number) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), y);

test("comes when the button has gone at the top, also after a jump, and goes at the footer", async ({
  page,
}) => {
  await open(page);
  const bar = page.getByRole("region", { name: /^Buy Linen shirt/ });
  await expect(bar).toHaveCount(0);
  // From above the button to below it, which was never in sight.
  await scrollTo(page, 2000);
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("button")).toBeInViewport({ ratio: 1 });
  await expect
    .poll(() => bar.evaluate((el) => Math.round(innerHeight - el.getBoundingClientRect().bottom)))
    .toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await scrollTo(page, 99999);
  await expect(bar).toHaveCount(0);
  await scrollTo(page, 0);
  await expect(bar).toHaveCount(0);
});

test("what gets the focus isn't covered, and the focus goes back when the bar closes", async ({
  page,
}) => {
  await open(page);
  await scrollTo(page, 1200);
  const button = page.getByRole("button", { name: "Buy now" });
  await button.focus();
  await page.keyboard.press("Tab");
  const link = page.getByRole("link", { name: "A link low in the page" });
  await expect(link).toBeFocused();
  const covered = () =>
    link.evaluate((el) => {
      const bar = document.querySelector("[data-slot=sticky-buy-bar]")?.getBoundingClientRect();
      return el.getBoundingClientRect().bottom > (bar?.top ?? 0);
    });
  expect(await covered()).toBe(false);

  await button.focus();
  await scrollTo(page, 700);
  await expect(page.getByRole("button", { name: "Add to cart" })).toBeFocused();
});
