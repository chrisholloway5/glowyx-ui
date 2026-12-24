import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-remembered");

const panel = (page: Page) => page.getByRole("region", { name: "Panel" });
const press = (page: Page, name: string) => page.getByRole("button", { name }).click();

test("a value is there after a reload at once, and doesn't glide into place @engines", async ({
  page,
}) => {
  await open(page, "Panel");
  await press(page, "Wider");
  // Left before the 200 ms are over, in which a write waits for the next one.
  await open(page, "Panel");
  await expect(panel(page)).toHaveText("Known");
  expect(await panel(page).evaluate((el) => el.getBoundingClientRect().width)).toBe(300);
  await expect(page.locator("html[data-restoring]")).toHaveCount(0);

  await press(page, "Wider");
  expect(await panel(page).evaluate((el) => el.getAnimations().length)).toBe(1);
});

test("another tab follows", async ({ page, context }) => {
  await open(page, "Panel");
  const other = await context.newPage();
  await open(other, "Panel");
  await press(page, "Wider");
  await expect(panel(other)).toHaveCSS("width", "300px");
  await press(other, "Forget");
  await expect(panel(page)).toHaveCSS("width", "200px");
});
