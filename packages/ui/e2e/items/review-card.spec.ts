import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/review-card.fixture");

// West of Greenwich a day that is read as midnight in UTC becomes the day before.
test.use({ timezoneId: "America/Los_Angeles" });

test("a day stays the day it was given as", async ({ page }) => {
  await openPage(page);
  const time = page.locator("time").first();
  await expect(time).toHaveAttribute("datetime", /^2026-11-03/);
  await expect(time).toContainText("3");
  await expect(time).not.toContainText("2,");
});

test("only a text that is cut can be opened, and its button stays under the pointer", async ({
  page,
}) => {
  await openPage(page);
  const long = page.getByRole("article", { name: /Long/ });
  await expect(page.getByRole("article", { name: /Short/ }).getByRole("button")).toHaveCount(0);
  const button = long.getByRole("button");
  await expect(button).toHaveCount(1);
  const folded = (await long.boundingBox())?.height ?? 0;
  await button.click();
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect.poll(async () => (await long.boundingBox())?.height ?? 0).toBeGreaterThan(folded);
  await button.click();
  await expect.poll(async () => (await long.boundingBox())?.height).toBe(folded);
  await expect(button).toBeInViewport();
});
