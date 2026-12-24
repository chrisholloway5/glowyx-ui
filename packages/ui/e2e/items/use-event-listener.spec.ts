import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-event-listener.fixture");
const tag = "@engines";

test("doesn't hear the click that turned it on", { tag }, async ({ page }) => {
  await open(page);
  // React draws between its own listener and the window's.
  await page.getByRole("button").click();
  await expect(page.getByTestId("clicks")).toHaveText("0");
  await page.getByRole("button").click();
  await expect(page.getByTestId("clicks")).toHaveText("1");
});

test("can keep the wheel from scrolling the page", { tag }, async ({ page }) => {
  await open(page);
  await page.getByTestId("box").hover();
  await page.mouse.wheel(0, 300);
  await expect(page.getByTestId("turned")).toHaveText("1");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.mouse.move(400, 500);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
});
