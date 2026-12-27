import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("changed-since-visit");

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("Next scrolls to the change and leaves it in sight under a sticky bar", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Long");
  await page.getByRole("button", { name: "Next change" }).click();
  const part = page.locator("[data-part=address]");
  await expect(part).toBeFocused();
  await expect(part).toBeInViewport({ ratio: 1 });
  const bar = await page.getByRole("group").boundingBox();
  const box = await part.boundingBox();
  expect(box?.y).toBeGreaterThanOrEqual((bar?.y ?? 0) + (bar?.height ?? 0));
});
