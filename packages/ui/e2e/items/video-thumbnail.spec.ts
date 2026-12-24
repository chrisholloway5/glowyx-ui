import { devices, expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/video-thumbnail.fixture");

/** One picture with three parts of 160 by 90: red, green and blue. */
async function serve(page: Page) {
  const asked: string[] = [];
  await page.route("http://stills.test/**", async (route) => {
    asked.push(route.request().url());
    await route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="90"><path fill="red" d="M0 0h160v90H0z"/><path fill="lime" d="M160 0h160v90H160z"/><path fill="blue" d="M320 0h160v90H320z"/></svg>',
    });
  });
  return asked;
}

const thumbnail = (page: Page, title: string) =>
  page.locator("[data-slot=video-thumbnail]", { has: page.getByRole("link", { name: title }) });

test("a preview fills the picture with one still after the other, then goes", {
  tag: "@engines",
}, async ({ page }) => {
  const asked = await serve(page);
  await open(page);
  const large = thumbnail(page, "Large");
  expect(asked).toEqual([]);
  await large.hover({ position: { x: 60, y: 120 } });
  const still = large.locator("[data-slot=video-thumbnail-still]");
  await expect(still).toBeVisible();
  // 160 px wide in the sheet, 320 here.
  const [box, picture] = [await large.boundingBox(), await still.boundingBox()];
  expect(picture?.width).toBeCloseTo(box?.width ?? 0, 0);
  expect(picture?.height).toBeCloseTo(box?.height ?? 0, 0);
  await expect(still).toHaveCount(0);
  expect(asked).toEqual(["http://stills.test/sheet.svg"]);
});

test("the focus from the keyboard starts a preview too", async ({ page }) => {
  await serve(page);
  await open(page);
  await page.keyboard.press("Tab");
  await expect(thumbnail(page, "Large")).toHaveAttribute("data-previewing", "");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Later", exact: true })).toBeFocused();
  await expect(thumbnail(page, "Large")).not.toHaveAttribute("data-previewing");
});

test("a small one keeps its length and hides the rest", async ({ page }) => {
  await open(page);
  const shown = (title: string, slot: string) =>
    thumbnail(page, title).locator(`[data-slot=video-thumbnail-${slot}]`);
  for (const slot of ["duration", "mark", "status", "actions"]) {
    await expect(shown("Large", slot)).toBeVisible();
  }
  await expect(shown("Small", "duration")).toBeVisible();
  for (const slot of ["mark", "status", "actions"]) {
    await expect(shown("Small", slot)).toBeHidden();
  }
});

test("as the trigger of a dialog it shows the focus and opens it", async ({ page }) => {
  await open(page);
  const trigger = page.getByRole("button", { name: "In a dialog" });
  const box = page.getByTestId("trigger").locator("[data-slot=video-thumbnail]");
  await expect(box).toHaveCSS("box-shadow", "none");
  await page.getByRole("link", { name: "Small" }).focus();
  await page.keyboard.press("Tab");
  await expect(trigger).toBeFocused();
  await expect(box).not.toHaveCSS("box-shadow", "none");
  await expect(box.locator("[data-slot=video-thumbnail-mark]")).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "The film" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("without a still there is one play sign at a time, and none on a locked one", async ({
  page,
}) => {
  await open(page);
  const sign = (id: string) => page.getByTestId(id).locator("[data-slot=image-placeholder] > svg");
  await expect(sign("trigger")).toBeVisible();
  await page.getByTestId("trigger").hover();
  await expect(sign("trigger")).toBeHidden();
  await expect(sign("locked")).toBeHidden();
});

test.describe("with a finger", () => {
  const { hasTouch, isMobile } = devices["Pixel 7"];
  test.use({ hasTouch, isMobile });

  test("a tap follows the link and starts nothing", async ({ page }) => {
    const asked = await serve(page);
    await open(page);
    await page.getByRole("link", { name: "Large" }).tap();
    await expect(page).toHaveURL(/#large$/);
    await page.waitForTimeout(500);
    expect(asked).toEqual([]);
  });
});
