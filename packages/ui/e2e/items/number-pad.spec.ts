import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/number-pad.fixture");
const pad = (page: Page) => page.getByRole("group", { name: "Amount" });
const key = (page: Page, name: string) => pad(page).getByRole("button", { name, exact: true });

test("the arrow keys go to the key on that side, also from right to left", async ({ page }) => {
  await openPage(page);
  await key(page, "5").focus();
  for (const [arrow, name] of [
    ["ArrowRight", "6"],
    ["ArrowRight", "6"],
    ["ArrowDown", "9"],
    ["ArrowDown", "Delete"],
    ["ArrowLeft", "0"],
    ["ArrowUp", "8"],
  ] as const) {
    await page.keyboard.press(arrow);
    await expect(key(page, name)).toBeFocused();
  }
  // Up from the first row to what stands above it, and back.
  await key(page, "2").focus();
  await page.keyboard.press("ArrowUp");
  await expect(pad(page).locator("[data-slot=number-pad-presets] :focus")).toHaveCount(1);
  await page.keyboard.press("ArrowDown");
  await expect(pad(page).locator("[data-slot=number-pad-keys] :focus")).toHaveCount(1);
});

test("the arrow keys find their way in a layout of one's own", async ({ page }) => {
  await openPage(page);
  const own = page.getByRole("group", { name: "Guests" });
  await own.getByRole("button", { name: "2" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(own.getByRole("button", { name: "1" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(own.getByRole("button", { name: "Delete" })).toBeFocused();
});

test("a mouse and the keyboard type one digit for each press", async ({ page }) => {
  await openPage(page);
  await key(page, "1").click();
  await key(page, "2").dblclick();
  // Safari gives a pressed button no focus of its own. A mouse draws no ring.
  await expect(key(page, "2")).toBeFocused();
  await expect(pad(page).locator(":focus-visible")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await page.keyboard.type("5");
  await expect(page.locator("output")).toHaveText("12225");
});

test("the smallest keys are 48px high, and the reason of a refusal moves nothing", async ({
  page,
}) => {
  await openPage(page);
  const box = await key(page, "7").boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(48);
  await key(page, "1").click();
  const whole = page.locator("[data-slot=number-pad]").first();
  const before = await whole.boundingBox();
  await page.keyboard.type(".234");
  await expect(page.getByText("No more than 2 digits after the point").first()).toBeVisible();
  expect(await whole.boundingBox()).toEqual(before);
  await expect(page.locator("output")).toHaveText("1.23");
});

test.describe("by touch", () => {
  test.use({ hasTouch: true });

  test("each tap is one digit, without a zoom", async ({ page }) => {
    await openPage(page);
    for (const digit of ["4", "4", "2"]) await key(page, digit).tap();
    await expect(page.locator("output")).toHaveText("442");
    await expect(key(page, "4")).toHaveCSS("touch-action", "manipulation");
  });
});
