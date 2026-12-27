import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("record-viewers");

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("the focus stays off the page when the last one goes while the list is open", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Leaving");
  const trigger = page.getByRole("button", { name: /have this open/ });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Go to Address" }).first().focus();
  await page.getByTestId("leave").dispatchEvent("pointerover");
  await page.getByTestId("leave").hover({ force: true });
  await expect(page.getByRole("dialog")).toContainText("Nobody else has this open");
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Nobody else has this open" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Nobody else has this open" })).toHaveCount(0);
});

test("a long name breaks inside a narrow list", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Narrow");
  await page.getByRole("button", { name: /have this open/ }).click();
  const list = page.getByRole("dialog");
  await expect(list).toBeInViewport({ ratio: 1 });
  expect(await list.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});
