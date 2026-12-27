import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-motion-budget");

test("is less on a page that can't keep up @engines", async ({ page }) => {
  await open(page, "Page");
  await expect(page.getByRole("status")).toHaveText("full");
  await page.getByRole("button").click();
  await expect(page.getByRole("status")).toHaveText("less", { timeout: 30_000 });
});

test("is still as soon as somebody asks the system for less motion @engines", async ({ page }) => {
  await open(page, "Page");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("status")).toHaveText("still");
});
