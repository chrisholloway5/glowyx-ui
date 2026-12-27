import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("save-clash");

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("with the keyboard: Save goes to the first open field, arrows choose, long values stay inside", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Narrow");
  await page.getByRole("button", { name: "Save" }).focus();
  await page.keyboard.press("Enter");
  const title = page.getByRole("radiogroup", { name: "Title" });
  await expect(title.getByRole("radio").first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(title.getByRole("radio", { name: /Ben/ })).toBeChecked();
  const root = page.locator("[data-slot=save-clash]");
  expect(await root.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
});

test("they save again while one types: the words and the caret stay, and it is saved once it was looked at", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Again");
  const body = page.locator("body");
  await page.getByRole("radio", { name: /Another value/ }).click();
  const box = page.getByRole("textbox", { name: "New title" });
  await expect(box).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.type("Our ");
  await page.getByTestId("again").hover();
  await expect(page.getByRole("radio", { name: "Ben’s: Shorter" })).toBeVisible();
  await expect(box).toBeFocused();
  await page.keyboard.type("own ");
  await expect(box).toHaveValue("Our own Summer plan");
  // Typed on after the news, so it is about the newer one.
  await expect(async () => {
    await page.getByRole("button", { name: "Save" }).click();
    await expect(body).toHaveAttribute("data-saved", "Our own Summer plan", { timeout: 200 });
  }).toPass();
});

test("the time stands under the heading from right to left too", async ({ page }) => {
  await open(page, "Again");
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const right = async (selector: string) => {
    const box = await page.locator(selector).boundingBox();
    return Math.round((box?.x ?? 0) + (box?.width ?? 0));
  };
  const time = page.locator("[data-slot=save-clash-head] time");
  await expect(time).toBeVisible();
  const { width } = (await time.boundingBox()) ?? { width: 0 };
  const head = await page.locator("[data-slot=save-clash-head]").boundingBox();
  // Only as wide as its words, and at the start of the line.
  expect(width).toBeLessThan((head?.width ?? 0) / 1.5);
  expect(await right("[data-slot=save-clash-head] time")).toBe(
    await right("[data-slot=save-clash-head]"),
  );
});
