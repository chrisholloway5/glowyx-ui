import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/process-steps.fixture");

/** Where the steps of the order are, and the line behind each: from the list's start, in pixels. */
const layout = (page: Page) =>
  page.getByRole("list", { name: "Your order" }).evaluate((list) => {
    const from = list.getBoundingClientRect();
    return [...list.children].map((step) => {
      const box = step.getBoundingClientRect();
      const line = getComputedStyle(step, "::before");
      return {
        x: Math.round(box.x - from.x),
        y: Math.round(box.y - from.y),
        line: [
          Math.round(Number.parseFloat(line.width)),
          Math.round(Number.parseFloat(line.height)),
        ],
      };
    });
  });

const setWidth = (page: Page, width: number) =>
  page.locator("#order").evaluate((node, to) => {
    node.style.width = `${to}px`;
  }, width);

test("side by side where each step has 7rem, else below each other", async ({ page }) => {
  await open(page);
  await setWidth(page, 480);
  const wide = await layout(page);
  expect(wide.map(({ x }) => x)).toEqual([0, 120, 240, 360]);
  expect(new Set(wide.map(({ y }) => y)).size).toBe(1);
  // From mark to mark, 4px from each.
  expect(wide[0]?.line).toEqual([120 - 24 - 8, 2]);

  await setWidth(page, 440);
  const narrow = await layout(page);
  expect(narrow.map(({ x }) => x)).toEqual([0, 0, 0, 0]);
  expect(narrow[1]?.y).toBeGreaterThan(24);
  expect(narrow[0]?.line[0]).toBe(2);
});

test("runs from the right in a right-to-left page", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await setWidth(page, 480);
  expect((await layout(page)).map(({ x }) => x)).toEqual([360, 240, 120, 0]);
});

test("a log that was closed opens again when the step fails", async ({ page }) => {
  await open(page);
  const title = page.getByRole("button", { name: /^Build/ });
  const log = page.getByText("The log of the build");
  await expect(log).toBeVisible();
  await title.focus();
  await page.keyboard.press("Enter");
  await expect(log).toBeHidden();
  await expect(title).toBeFocused();
  await page.getByRole("button", { name: "Let it fail" }).click();
  await expect(log).toBeVisible();
  await expect(page.getByRole("status").last()).toContainText("Step 1 of 2 failed: Build");
});
