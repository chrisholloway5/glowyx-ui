import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("review-form");

/** One pixel, as a PNG. */
const pixel = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const photo = (name: string) => ({ name, mimeType: "image/png", buffer: pixel });

test("on a phone the photos stand in a row, and none more than allowed", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, "Coat", { host: "reset" });
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("radio", { name: "4 stars, Very good" }).click();
  await expect(page.getByRole("textbox", { name: /^Your review/ })).toBeVisible();

  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Add photos" }).click();
  await (await chooser).setFiles([photo("a.png"), photo("b.png")]);
  const tiles = page.getByRole("list", { name: "Photos" }).getByRole("listitem");
  await expect(tiles).toHaveCount(2);
  const [first, second] = [await tiles.nth(0).boundingBox(), await tiles.nth(1).boundingBox()];
  expect(first).toMatchObject({ width: 72, height: 72 });
  expect(second?.y).toBe(first?.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const again = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Add photos" }).click();
  await (await again).setFiles([photo("c.png"), photo("d.png")]);
  await expect(tiles).toHaveCount(3);
  await expect(page.getByText("d.png was not added. The limit is 3 files.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add photos" })).toHaveCount(0);
  await page.getByRole("button", { name: "Remove a.png" }).click();
  await expect(page.getByRole("button", { name: "Add photos" })).toBeVisible();
});

test("a draft is back after a reload, and the answer comes into sight", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 500 });
  await open(page, "Coat");
  await page.getByRole("radio", { name: "5 stars, Great" }).click();
  await page.getByRole("textbox").fill("Warm and light.");
  await open(page, "Coat");
  await expect(page.getByText("Your draft is back.")).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveValue("Warm and light.");
  await page.getByRole("button", { name: "Send review" }).click();
  const title = page.getByRole("heading", { name: "Thank you for your review" });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport({ ratio: 1 });
  await open(page, "Coat");
  await expect(page.getByRole("radio", { name: "5 stars, Great" })).not.toBeChecked();
  await expect(page.getByText("Your draft is back.")).toHaveCount(0);
});

test("the questions are answered with the keyboard alone", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Steps", { host: "reset" });
  await page.getByRole("radio", { name: "1 star, Poor" }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "3 stars, Good" })).toBeChecked();
  await page.getByRole("button", { name: "Next" }).press("Enter");
  await expect(page.getByRole("group", { name: "Question 2 of 3" })).toBeFocused();
  await page.getByRole("button", { name: "Next" }).press("Enter");
  await expect(page.getByRole("group", { name: "Question 3 of 3" })).toBeFocused();
  await page.getByRole("textbox", { name: /^Headline/ }).fill("Fits");
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText(
    '{"rating":3,"title":"Fits","text":"","aspects":{},"photos":[]}',
  );
});
