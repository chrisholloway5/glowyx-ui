import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "payment-failed", show: "block" };
/** The page that a mail leads to: nobody is signed in, and no bar stands above it. */
const mail = { bar: null, account: null };

test("pays from the keyboard, and stands on Paid afterwards", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, show, { props: mail });
  await page.getByRole("radio", { name: /Visa, ending in 4242/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Another card" })).toBeChecked();
  await expect(page.getByText("Its number goes straight to our payment provider.")).toBeVisible();
  await page.getByRole("button", { name: "Pay $108.00" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  const title = page.getByRole("heading", { level: 1, name: "Paid" });
  await expect(title).toBeFocused();
  // It is a sample, and says so instead of a thank-you.
  await expect(page.getByText("This is a sample: nothing was charged.")).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(0);
});

test("shows the sum, the reason and the button at once on a phone", { tag: "@engines" }, async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 667 });
  await openPiece(page, show, { props: mail });
  const pay = page.getByRole("button", { name: "Pay $108.00" });
  await expect(pay).toBeInViewport({ ratio: 1 });
  await page.getByRole("radio", { name: "Another card" }).click();
  await expect(page.getByText("Card number")).toBeInViewport({ ratio: 1 });
  // A line for the next phone, whose letters are wider: the button isn't at the very edge.
  await expect
    .poll(async () => {
      const { y = 667, height = 0 } = (await pay.boundingBox()) ?? {};
      return 667 - y - height;
    })
    .toBeGreaterThanOrEqual(24);
});

test("the bar stays away for the day once it is closed, and pushes the app down instead of covering it", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const bar = page.getByRole("region", { name: "Payment", exact: true });
  await expect(bar).toContainText("Everything keeps working until June 29, 2026.");
  const { y = 0, height = 0 } = (await bar.boundingBox()) ?? {};
  const below = await page.getByRole("region", { name: /We couldn’t charge/ }).boundingBox();
  expect(below?.y).toBeGreaterThanOrEqual(y + height - 1);
  await bar.getByRole("button", { name: "Close until tomorrow" }).click();
  await expect(bar).toHaveCount(0);
  await page.reload();
  await page.locator("html[data-ready]").waitFor({ state: "attached" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(bar).toHaveCount(0);
  const props = { today: "2026-06-19", bar: { today: "2026-06-19" } };
  await openPiece(page, show, { props });
  await expect(bar).toBeVisible();
});
