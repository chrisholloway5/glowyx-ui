import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/series-picker.fixture");

test("walks a long list from the search and empties it before it closes", async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Series: 1 chosen" });
  await button.click();
  const search = page.getByRole("combobox", { name: "Find a series" });
  await expect(search).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press("PageDown");
  await expect(page.getByRole("option", { name: "Series 41" })).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Remove Series 41" })).toBeVisible();
  await search.fill("499");
  await page.keyboard.press("Escape");
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(search).toBeHidden();
  await expect(page.getByRole("button", { name: "Series: 2 chosen" })).toBeFocused();
});
