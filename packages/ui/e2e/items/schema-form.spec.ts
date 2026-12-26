import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("schema-form");
const field = (page: Page, name: string) =>
  page.locator("[data-slot=field]").filter({ has: page.getByLabel(name) });
const between = async (page: Page, upper: string, lower: string) => {
  const [above, below] = [
    await field(page, upper).boundingBox(),
    await field(page, lower).boundingBox(),
  ];
  return Math.round((below?.y ?? 0) - (above?.y ?? 0) - (above?.height ?? 0));
};

test("fields stand evenly, a checkbox among them too", async ({ page }) => {
  await open(page, "Company");
  const gap = await between(page, "Name", "For a company");
  expect(gap).toBe(24);
  expect(await between(page, "For a company", "Email")).toBe(gap);
});

test("a section whose questions are all hidden leaves no trace", async ({ page }) => {
  await open(page, "Company");
  const title = page.getByText("Company", { exact: true });
  const shut = await between(page, "Email", "Street");
  await expect(title).toBeHidden();
  await page.getByRole("checkbox").click();
  await expect(title).toBeVisible();
  await expect(page.getByRole("textbox", { name: "VAT number" })).toBeVisible();
  await page.getByRole("checkbox").click();
  await expect(title).toBeHidden();
  await expect.poll(() => between(page, "Email", "Street")).toBe(shut);
});

test("a server's error brings a hidden question back, with its title and the focus", async ({
  page,
}) => {
  await open(page, "Company");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Company", { exact: true })).toBeVisible();
  const vat = page.getByRole("textbox", { name: "VAT number" });
  await expect(vat).toBeFocused();
  await expect(vat).toHaveAccessibleDescription("We need the number.");
});

test("a long word in a label, an option or a title breaks and widens nothing", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "LongWords");
  const wide = await page.evaluate(() =>
    [...document.querySelectorAll("form *:not([data-unseen], option)")].flatMap((e) =>
      e.getBoundingClientRect().right > 320
        ? [`${e.localName} ${e.getAttribute("data-slot")}`]
        : [],
    ),
  );
  expect(wide).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
