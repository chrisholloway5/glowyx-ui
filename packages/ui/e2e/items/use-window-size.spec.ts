import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-window-size.fixture");

test("gives the numbers media queries see, also after a resize", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 600 });
  await open(page);
  const one = page.getByTestId("one");
  await expect(one).toHaveText("900 600");
  await page.setViewportSize({ width: 500, height: 700 });
  await expect(one).toHaveText("500 700");
  await expect(page.getByTestId("two")).toHaveText("500 700");
  expect(await page.evaluate(() => matchMedia("(width: 500px) and (height: 700px)").matches)).toBe(
    true,
  );
});

test("doesn't render for resize events that change nothing", async ({ page }) => {
  await open(page);
  const one = page.getByTestId("one");
  await expect(one).toHaveText(/\d/);
  const before = await one.getAttribute("data-renders");
  await page.evaluate(async () => {
    for (let i = 0; i < 20; i++) window.dispatchEvent(new Event("resize"));
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
  });
  expect(await one.getAttribute("data-renders")).toBe(before);
});
