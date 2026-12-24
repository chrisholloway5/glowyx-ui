import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/calendar.fixture");

test("nothing moves when what stands under the days arrives", async ({ page }) => {
  await open(page);
  const calendar = page.getByRole("group", { name: "Fares" });
  const last = calendar.getByRole("button", { name: /31 March/ });
  const before = [await calendar.boundingBox(), await last.boundingBox()];
  await page.getByRole("button", { name: "Load" }).click();
  await expect(last).toHaveText("31£54");
  expect([await calendar.boundingBox(), await last.boundingBox()]).toEqual(before);
});

test("a form without a day leads to the calendar, and Enter chooses one", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const calendar = page.getByRole("group", { name: "Pick-up day" });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(calendar.getByRole("button", { name: /10 December/ })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("output")).toHaveText("2026-12-11");
});
