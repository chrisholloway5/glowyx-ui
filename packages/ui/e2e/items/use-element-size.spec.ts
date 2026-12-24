import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-element-size.fixture");

test("knows the size before the first paint, and then what the observer says", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  for (const [name, size] of [
    ["border", "400 x 100"],
    ["content", "370 x 70"],
    // A transform changes the picture, not the size.
    ["scaled", "400 x 100"],
    ["hidden", "0 x 0"],
  ] as const) {
    await expect(page.getByTestId(`${name}-first`)).toHaveText(size);
    await expect(page.getByTestId(`${name}-size`)).toHaveText(size);
  }
  await expect(page.getByTestId("exact-size")).toHaveText("100.25 x 20");
  await expect(page.getByTestId("svg-size")).toHaveText("120 x 40");
});

test("follows a hidden element that is shown, and one that is resized", async ({ page }) => {
  await open(page);
  await page.getByTestId("hidden").evaluate((el) => {
    el.style.display = "";
  });
  await expect(page.getByTestId("hidden-size")).toHaveText("400 x 100");
  await page.getByTestId("border").evaluate((el) => {
    el.style.width = "250.4px";
  });
  await expect(page.getByTestId("border-size")).toHaveText("250 x 100");
});
