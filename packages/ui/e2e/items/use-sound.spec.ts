import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-sound.fixture");

test("plays from the first press on, and by itself after that", async ({ page }) => {
  const complaints: string[] = [];
  page.on("console", (message) => complaints.push(message.text()));
  await open(page);
  // Playwright's own scripts count as a press, so the silence before it is for the unit test.
  await page.getByRole("button").click();
  await expect(page.getByRole("button")).toHaveText("Ring true");
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.play())).toBe(true);
  expect(complaints).toEqual([]);
});
