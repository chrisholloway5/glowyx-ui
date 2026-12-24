import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-draft");

const offer = (page: Page) => page.getByRole("status");
const text = (page: Page) => page.getByLabel("Text");

test("what was typed just before a reload is offered, and not after sending @engines", async ({
  page,
}) => {
  await open(page, "Form");
  await text(page).fill("Dear Ada");
  // Within the 800 ms that a write waits.
  await page.reload();
  await expect(offer(page)).toHaveText("Found Dear Ada");
  await expect(text(page)).toHaveValue("");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(text(page)).toHaveValue("Dear Ada");
  await expect(offer(page)).toHaveText("Nothing found");
  await page.getByRole("button", { name: "Send" }).click();
  await page.reload();
  await expect(page.locator("html[data-hydrated]")).toHaveCount(1);
  await expect(offer(page)).toHaveText("Nothing found");
});

test("another tab with the same form hears of the draft", async ({ page, context }) => {
  await open(page, "Form");
  const other = await context.newPage();
  await open(other, "Form");
  await text(page).fill("Dear Ada");
  await expect(offer(other)).toHaveText("Found Dear Ada");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(offer(other)).toHaveText("Nothing found");
});
