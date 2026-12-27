import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("double-entry-warning");

test("it comes below the field, which stays where it was", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Typing");
  const field = page.getByRole("textbox", { name: "Name" });
  const before = await field.boundingBox();
  await field.fill("Pn");
  await expect(page.getByRole("region", { name: "Possible duplicates" })).toBeVisible();
  expect(await field.boundingBox()).toEqual(before);
  await page.getByRole("button", { name: "It is a new one" }).focus();
  await page.keyboard.press("Enter");
  await expect(field).toBeFocused();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("long names wrap", async ({ page }) => {
    await open(page, "Typing");
    await page.getByRole("textbox", { name: "Name" }).fill("Pn");
    await expect(page.getByRole("region", { name: "Possible duplicates" })).toBeVisible();
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(wide).toBeLessThanOrEqual(0);
  });
});
