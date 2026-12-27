import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-task-queue");

test("jobs end, and hundreds of steps draw no more than the frames", async ({ page }) => {
  await open(page, "Jobs");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("paragraph")).toHaveText("4 of 4, 100", { timeout: 20_000 });
  // 400 steps came.
  expect(Number(await page.getByRole("status").textContent())).toBeLessThan(250);
});
