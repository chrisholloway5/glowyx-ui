import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/variant-picker.fixture");

test("a value that is pointed at says its name, and nothing moves", async ({ page }) => {
  await openPage(page);
  const volume = page.getByRole("radio", { name: /^250/ });
  const before = await volume.boundingBox();
  await page.getByRole("radio", { name: /^Night over sand/ }).hover();
  await expect(page.getByText("Night over sand", { exact: true })).toBeVisible();
  expect(await volume.boundingBox()).toEqual(before);
});

test("the arrow keys go on within an option", async ({ page }) => {
  await openPage(page);
  await page.getByRole("radio", { name: /^Sea/ }).click();
  await page.getByRole("radio", { name: /^250/ }).click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /^600/ })).toBeFocused();
  await expect(page.getByRole("radio", { name: /^600/ })).toBeChecked();
  await expect(page.getByRole("radio", { name: /^Sea/ })).toBeChecked();
});

test("a refused form goes to the first option that nobody has chosen", async ({ page }) => {
  await openPage(page);
  const send = page.getByRole("button", { name: "Send" });
  await page.getByRole("radio", { name: /^Sea/ }).click();
  await send.click();
  await expect(page.getByText("Choose a glaze and a volume.")).toBeVisible();
  await expect(page.getByRole("radio", { name: /^250/ })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByText("Choose a glaze and a volume.")).toHaveCount(0);
  await send.click();
  await expect(page.getByText("Sent: Sea 250 ml")).toBeVisible();
});

test("long words wrap in the label and in the values", async ({ page }) => {
  await openPage(page);
  const wide = await page
    .getByRole("group", { name: "Long words" })
    .evaluate((root) => root.scrollWidth - root.clientWidth);
  expect(wide).toBeLessThanOrEqual(8); // The tick stands out by 6px.
});
