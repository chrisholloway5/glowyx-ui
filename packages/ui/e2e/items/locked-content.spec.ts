import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("locked-content");

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("the message stays in view in the middle of long content, which nobody can reach", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 500 });
  await open(page, "Long");
  const message = page.getByRole("region", { name: "All the orders" });
  await expect(message).toBeInViewport({ ratio: 1 });
  for (const top of [900, 1700]) {
    await page.evaluate((y) => window.scrollTo(0, y), top);
    await expect(message).toBeInViewport({ ratio: 1 });
  }
  await expect(page.getByRole("link", { name: "More", includeHidden: false })).toHaveCount(0);
  await page.getByRole("button", { name: "Before" }).focus();
  // WebKit goes to buttons and links with Tab only when it is told to: focus shows the same there.
  expect(
    await page.locator("a").evaluate((link) => {
      link.focus();
      return document.activeElement === link;
    }),
  ).toBe(false);
});

test("Tab goes to the message and past what lies under it", async ({ page }) => {
  await open(page, "Long");
  await page.getByRole("button", { name: "Before" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Open" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "After" })).toBeFocused();
});

test("low content has a message of one line, no higher than itself", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Low");
  const box = page.locator("[data-slot=locked-content]");
  const message = page.getByRole("region", { name: "All the orders" });
  expect((await message.boundingBox())?.height).toBeLessThan(50);
  const before = (await box.boundingBox())?.height;
  await page.getByRole("button", { name: "Open" }).click();
  expect((await box.boundingBox())?.height).toBe(before);
});

test("opening shows all of it, and the focus goes to its start", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Fade");
  const last = page.getByText("Order 12");
  await expect(last).not.toBeInViewport();
  await page.getByRole("button", { name: "Open" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-slot=locked-content-preview]")).toBeFocused();
  expect((await page.locator("[data-slot=locked-content]").boundingBox())?.height).toBeGreaterThan(
    480,
  );
  await expect(page.getByRole("link", { name: "More" })).toBeVisible();
});

test("prints only the message", async ({ page }) => {
  await open(page, "Long");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByText("Order 1", { exact: true })).toBeHidden();
  await expect(page.getByText("All the orders")).toBeVisible();
  expect((await page.locator("[data-slot=locked-content]").boundingBox())?.height).toBeLessThan(
    300,
  );
});
