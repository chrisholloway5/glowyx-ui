import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-resend");

test("a reload neither ends the wait nor starts it anew @engines", async ({ page }) => {
  await open(page, "Mail");
  await expect(page.getByText("Ready")).toBeVisible();
  await page.getByRole("button", { name: "Send again" }).click();
  await expect(page.getByText(/^Wait (600|59\d)$/)).toBeVisible();
  // The server's HTML says "Wait 1", and hydrating it leaves no word in the console.
  await open(page, "Mail");
  await expect(page.getByText(/^Wait 59\d$/)).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("0");
});
