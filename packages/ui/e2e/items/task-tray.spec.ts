import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("task-tray");

const tray = (page: Page) => page.getByRole("region", { name: "Tasks" });

test("stands in the corner, scrolls inside, and folds to its head", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "App");
  await page.getByRole("button", { name: "Add thirty" }).click();
  const box = await tray(page).boundingBox();
  expect(box?.width).toBe(352);
  expect((box?.x ?? 0) + 352).toBe(1000 - 16);
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBe(700 - 16);
  expect(box?.height).toBeLessThan(400);
  await page.getByRole("button", { name: "Working on 1 of 30" }).click();
  const folded = await tray(page).boundingBox();
  expect(folded?.height).toBeLessThan(48);
  expect((folded?.y ?? 0) + (folded?.height ?? 0)).toBe(700 - 16);
});

test("comes folded on a phone, within its width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "App");
  await page.getByRole("button", { name: "Add thirty" }).click();
  await expect(page.getByRole("button", { name: "Working on 1 of 30" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  const box = await tray(page).boundingBox();
  expect(box?.x).toBe(16);
  expect(box?.width).toBe(288);
});

test("keeps the focus while rows move and go", { tag: "@engines" }, async ({ page }) => {
  await open(page, "App");
  await page.getByRole("button", { name: "Add thirty" }).click();
  await page.getByRole("button", { name: "Cancel Photo 1.jpg", exact: true }).focus();
  await page
    .getByRole("button", { name: "End the first" })
    .evaluate((button: HTMLButtonElement) => button.click());
  const first = page.getByRole("button", { name: "Remove Photo 1.jpg", exact: true });
  // It is the last row now, and its cross has another name.
  await expect(page.locator("[data-task]").last()).toContainText("Photo 1.jpg");
  await expect(first).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Cancel Photo 30.jpg" })).toBeFocused();
});

test("asks before it stops the work, and gives the focus back", async ({ page }) => {
  await open(page, "App");
  const start = page.getByRole("button", { name: "Start a film" });
  await start.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Film.mp4", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Keep going" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(tray(page)).toHaveCount(0);
  await expect(start).toBeFocused();
});
