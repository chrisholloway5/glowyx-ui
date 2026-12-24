import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/tooltip-extras.fixture");

const tooltip = (page: Page) => page.locator("[data-slot=tooltip-content]");
const reason = (page: Page) => tooltip(page).filter({ hasText: "Add a title first." });
const publish = (page: Page) => page.getByRole("button", { name: "Publish" });
/** Playwright would wait until the button is no longer disabled. */
const anyway = { force: true };

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  const { x, y, width, height } = found;
  return {
    left: x,
    top: y,
    right: x + width,
    bottom: y + height,
    x: x + width / 2,
    y: y + height / 2,
  };
}

/** Waits until it stands still: it scales in. */
const settled = (locator: Locator) =>
  locator.evaluate((element) => Promise.all(element.getAnimations().map((each) => each.finished)));

/** The arrow reaches from the tooltip towards the trigger, at its middle, and stops before its focus ring. */
async function expectPoints(
  page: Page,
  trigger: Locator,
  side: "top" | "bottom" | "left" | "right",
) {
  await expect(tooltip(page)).toHaveCount(1);
  await settled(tooltip(page));
  const arrow = await box(page.locator("[data-slot=tooltip-arrow]"));
  const [popup, button] = [await box(tooltip(page)), await box(trigger)];
  const across = side === "top" || side === "bottom" ? "x" : "y";
  expect(Math.abs(arrow[across] - button[across])).toBeLessThan(1);
  const [out, gap] = {
    top: [arrow.bottom - popup.bottom, button.top - arrow.bottom],
    bottom: [popup.top - arrow.top, arrow.top - button.bottom],
    left: [arrow.right - popup.right, button.left - arrow.right],
    right: [popup.left - arrow.left, arrow.left - button.right],
  }[side];
  expect(out).toBeGreaterThan(3);
  expect(out).toBeLessThan(6);
  expect(gap).toBeGreaterThan(5);
}

test("the arrow points at the middle of the trigger on every side", async ({ page }) => {
  await open(page);
  for (const [name, side] of [
    ["top", "top"],
    ["bottom", "bottom"],
    ["left", "left"],
    ["right", "right"],
    ["inline-start", "left"],
    ["inline-end", "right"],
  ] as const) {
    const trigger = page.getByRole("button", { name, exact: true });
    await trigger.focus();
    await page.keyboard.press("Shift");
    await trigger.hover();
    await expectPoints(page, trigger, side);
    await page.keyboard.press("Escape");
    await expect(tooltip(page)).toHaveCount(0);
  }
});

test("the arrow follows the writing direction, and the tooltip to the other side", async ({
  page,
}) => {
  await open(page, { dir: "rtl" });
  const start = page.getByRole("button", { name: "inline-start" });
  await start.hover();
  await expectPoints(page, start, "right");
  await page.keyboard.press("Escape");
  await expect(tooltip(page)).toHaveCount(0);
  const edge = page.getByRole("button", { name: "At the edge" });
  await edge.hover();
  await expectPoints(page, edge, "bottom");
});

test("a press shows the reason at once, and it goes when the pointer leaves", async ({ page }) => {
  await open(page);
  await publish(page).click(anyway);
  // Sooner than a tooltip shows on hover.
  await expect(reason(page)).toBeVisible({ timeout: 400 });
  await page.waitForTimeout(800);
  await expect(reason(page)).toBeVisible();
  await publish(page).click(anyway);
  await expect(reason(page)).toBeVisible();
  await page.getByText("Elsewhere").hover();
  await expect(reason(page)).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText("0");
});

test("the same button works, and keeps focus, once the reason goes", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Add a title soon" }).click();
  await publish(page).focus();
  await expect(publish(page)).not.toHaveAttribute("aria-disabled");
  await expect(publish(page)).toBeFocused();
  await expect(reason(page)).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("1");
});

test("a menu stays shut while there is a reason", async ({ page }) => {
  await open(page);
  const trigger = page.getByRole("button", { name: "Export" });
  await trigger.click(anyway);
  await expect(tooltip(page)).toHaveText("There is nothing to export.");
  for (const key of ["Enter", "Space", "ArrowDown"]) await page.keyboard.press(key);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(tooltip(page)).toHaveText("There is nothing to export.");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });
  test("a tap shows the reason, a second tap or one elsewhere hides it", async ({ page }) => {
    await open(page);
    await publish(page).tap(anyway);
    await expect(reason(page)).toBeVisible();
    await page.waitForTimeout(800);
    await expect(reason(page)).toBeVisible();
    await publish(page).tap(anyway);
    await expect(reason(page)).toHaveCount(0);
    await publish(page).tap(anyway);
    await expect(reason(page)).toBeVisible();
    await page.getByText("Elsewhere").tap();
    await expect(reason(page)).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText("0");
  });
});
