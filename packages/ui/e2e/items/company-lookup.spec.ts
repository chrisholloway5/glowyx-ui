import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("company-lookup");
const everywhere = { tag: "@engines" };

const field = (page: Page) => page.getByRole("combobox", { name: "Company" });

async function choose(page: Page) {
  await open(page, "Single");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await field(page).click();
  await page.keyboard.type("no");
  await page.getByRole("option", { name: /1234/ }).click();
}

test("goes from the field to the card and back with the keys", everywhere, async ({ page }) => {
  await choose(page);
  const change = page.getByRole("button", { name: "Change" });
  await expect(change).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue(/Nordwind/);
  await page.keyboard.press("Escape");
  await expect(change).toBeFocused();
  await expect(page.locator("input[name=firm]")).toHaveValue("1");
});

test("fits a long name into a screen of 320 px", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await choose(page);
  await expect(page.locator("[data-slot=company-lookup-card]")).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("takes the company away when the emptied field is left", everywhere, async ({ page }) => {
  await choose(page);
  await page.getByRole("button", { name: "Change" }).click();
  // The last letter with a key of its own: the name must not come back at once.
  await field(page).fill("N");
  await page.keyboard.press("Backspace");
  await expect(field(page)).toHaveValue("");
  // Beside the open list, which stands over the button.
  await page.mouse.click(700, 20);
  await expect(page.locator("[data-slot=company-lookup-card]")).toHaveCount(0);
  await expect(field(page)).toHaveValue("");
  await expect
    .poll(() =>
      page.getByTestId("form").evaluate((form: HTMLFormElement) => new FormData(form).get("firm")),
    )
    .toBe("");
});

test("gives the name back when half a word is left", everywhere, async ({ page }) => {
  await choose(page);
  await page.getByRole("button", { name: "Change" }).click();
  await field(page).fill("xy");
  await page.mouse.click(700, 20);
  await expect(field(page)).toHaveValue(/Nordwind/);
});
