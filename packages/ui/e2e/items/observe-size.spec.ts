import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/observe-size.fixture");

test("reports each kind of size as the page shows it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const seen = (name: string) => expect(page.getByTestId(name));
  await seen("border").toHaveAttribute("data-seen", "100x40");
  await seen("content").toHaveAttribute("data-seen", "78x18");
  await seen("vertical").toHaveAttribute("data-seen", "50x120");
  await seen("scaled").toHaveAttribute("data-seen", "60x20");
  await seen("hidden").toHaveAttribute("data-seen", "0x0");
  // Safari says nothing by itself to the second one that watches an element.
  await seen("twice").toHaveAttribute("data-second", "70");

  await page.getByTestId("border").evaluate((el) => {
    (el as HTMLElement).style.width = "120px";
  });
  await seen("border").toHaveAttribute("data-seen", "100x40 120x40");
});

test("a callback that changes its own size comes to rest", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const swings = async () =>
    (await page.getByTestId("swinging").getAttribute("data-seen"))?.split(" ").length ?? 0;
  await page.waitForTimeout(600);
  const rested = await swings();
  expect(rested).toBeGreaterThan(1);
  expect(rested).toBeLessThan(10);
  await page.waitForTimeout(400);
  expect(await swings()).toBe(rested);
});
