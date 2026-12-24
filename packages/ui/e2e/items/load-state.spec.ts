import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/load-state.fixture");

test("what follows stays where it is while the skeleton stands in", async ({ page }) => {
  await open(page);
  const after = page.getByText("After");
  const before = (await after.boundingBox())?.y;
  await page.getByRole("button", { name: "pending" }).click();
  await expect(page.locator("[data-slot^=skeleton]").first()).toBeVisible();
  expect((await after.boundingBox())?.y).toBe(before);
  await page.getByRole("button", { name: "refetch" }).click();
  await page.getByRole("button", { name: "success" }).click();
  await expect(page.getByText("Forty orders")).toBeVisible();
  // The bar of a refetch lies over the content.
  expect((await after.boundingBox())?.y).toBe(before);
});

test("the focus is in the area when the button that had it goes", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "error" }).click();
  const retry = page.getByRole("group", { name: "Orders" }).getByRole("button");
  await retry.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Forty orders")).toBeVisible();
  await expect(page.getByRole("group", { name: "Orders" })).toBeFocused();
});
