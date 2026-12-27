import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./access-list.fixture.js";

const open = fixture("../items/access-list.fixture");

test("fits a narrow screen with long names", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});

test("changes a right and removes a person from the keyboard", async ({ page }) => {
  await open(page);
  const select = page.getByRole("combobox", { name: "Right of Ben Okoro" });
  await select.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Owner" }).press("Enter");
  await expect(select).toContainText("Owner");
  await expect(select).toBeFocused();
  await page.getByRole("button", { name: "Remove Ben Okoro" }).press("Enter");
  await expect(page.getByRole("combobox", { name: "Right of Lea Novak" })).toBeFocused();
});

test("puts the rights at the far side in right-to-left text", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const name = await page.getByText("Ben Okoro", { exact: true }).boundingBox();
  const select = await page.getByRole("combobox", { name: "Right of Ben Okoro" }).boundingBox();
  expect(select?.x).toBeLessThan(name?.x ?? 0);
});

test("removes one row for a double press", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Remove Ben Okoro" }).dblclick();
  await expect(page.getByText("Ben Okoro")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Remove Lea Novak" })).toBeVisible();
});

test("moves on when somebody else takes a person away whose rights are open", async ({ page }) => {
  await open(page);
  await page.getByRole("combobox", { name: "Right of Ben Okoro" }).press("Enter");
  await expect(page.getByRole("option", { name: "Owner" })).toBeVisible();
  await page.evaluate(() => window.takeAway("b"));
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "Right of Lea Novak" })).toBeFocused();
});

test("takes the focus to the list when the last person goes", async ({ page }) => {
  await open(page);
  await page.getByRole("combobox", { name: "Right of Ben Okoro" }).focus();
  await page.evaluate(() => {
    for (const id of ["a", "c", "b"]) window.takeAway(id);
  });
  await expect(page.getByRole("list", { name: "Who has access" })).toBeFocused();
});

test("shows which right somebody has with text of double the size on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 900 });
  await open(page);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const select = page.getByRole("combobox", { name: "Right of Ben Okoro" });
  const words = await select.getByText("Can view").evaluate((element) => {
    const all = document.createRange();
    all.selectNodeContents(element);
    return { seen: element.clientWidth, whole: all.getBoundingClientRect().width };
  });
  expect(words.seen).toBeGreaterThanOrEqual(Math.floor(words.whole));
  const list = page.getByRole("list", { name: "Who has access" });
  expect(await list.evaluate((all) => all.scrollWidth - all.clientWidth)).toBeLessThanOrEqual(0);
});
