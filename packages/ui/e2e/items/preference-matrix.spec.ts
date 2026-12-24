import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/preference-matrix.fixture");

test("the focus and what is on survive the change from table to list and back", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await open(page);
  const push = page.getByRole("checkbox", { name: "Push: Comments on my tasks" });
  await push.focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("table", { name: "Notifications" })).toBeVisible();

  await page.setViewportSize({ width: 320, height: 700 });
  await expect(page.getByRole("heading", { name: "Comments on my tasks" })).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(push).toBeFocused();
  await expect(push).toBeChecked();

  await page.setViewportSize({ width: 900, height: 700 });
  await expect(page.getByRole("table", { name: "Notifications" })).toBeVisible();
  await expect(page.getByRole("heading")).toHaveCount(0);
  await expect(push).toBeFocused();
});

test("five columns need no sideways scrolling at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  await expect(page.getByRole("heading", { name: "New sign-ins" })).toBeVisible();
  const over = await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll("[data-slot=table-container]")].map(
      (box) => box.scrollWidth - box.clientWidth,
    ),
  );
  expect(over).toEqual([0, 0]);
});

test("a long word wraps beside its control, clear of the sign that it is being saved", async ({
  page,
}) => {
  // As with large text on a small phone.
  await page.setViewportSize({ width: 240, height: 900 });
  await open(page);
  const cell = page.locator("label", {
    has: page.getByRole("checkbox", { name: /^Benach.*: Comments/ }),
  });
  const word = await cell.locator("[data-slot=preference-matrix-cell-name]").evaluate((element) => {
    const text = document.createRange();
    text.selectNodeContents(element);
    return text.getBoundingClientRect().right;
  });
  const sign = await cell.locator("[data-slot=preference-matrix-saving]").boundingBox();
  expect(word).toBeLessThanOrEqual((sign?.x ?? 0) + 1);
});

test("many columns leave the rows' names room, and the table scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 620, height: 700 });
  await open(page);
  await expect(page.getByRole("table", { name: "Notifications" })).toBeVisible();
  const text = page.locator("[data-slot=preference-matrix-row-text]").first();
  expect((await text.boundingBox())?.width).toBeGreaterThanOrEqual(128);
});

test("a press anywhere in a cell changes it, once", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await open(page);
  const email = page.getByRole("checkbox", { name: "Email: Comments on my tasks" });
  const cell = page.locator("td", { has: email });
  await cell.click({ position: { x: 6, y: 6 } });
  await expect(email).toBeChecked();
  await cell.click({ position: { x: 6, y: 6 } });
  await expect(email).not.toBeChecked();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, viewport: { width: 900, height: 700 } });

  test("a tap on a locked cell shows its reason, and a tap elsewhere takes it away", async ({
    page,
  }) => {
    await open(page);
    const tip = page.locator("[data-slot=tooltip-content]");
    // Playwright waits for an aria-disabled element to be enabled, a finger doesn't.
    await page.getByRole("checkbox", { name: "Email: New sign-ins" }).tap({ force: true });
    await expect(tip).toHaveText("Always on.");
    await page.getByRole("checkbox", { name: "Push: Comments on my tasks" }).tap();
    await expect(tip).toHaveCount(0);
  });
});
