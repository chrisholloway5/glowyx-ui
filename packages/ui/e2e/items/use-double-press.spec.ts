import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-double-press.fixture");
const tag = "@engines";

test("tells two presses of a mouse and of the keys from one", { tag }, async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Report" });
  const single = page.getByTestId("single");
  const double = page.getByTestId("double");
  await button.dblclick();
  await expect(double).toHaveText("1");
  await expect(single).toHaveText("0");
  await button.press("Enter");
  await expect(single).toHaveText("1");
  await button.press("Shift+Enter");
  await expect(double).toHaveText("2");
  await expect(single).toHaveText("1");
  await button.click();
  await expect(single).toHaveText("2");
  await expect(double).toHaveText("2");
});

test("leaves a press on a label to its checkbox", { tag }, async ({ page }) => {
  await open(page);
  await page.getByText("Print it").click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await page.getByText("Print it").dblclick();
  // A press that counts comes after those that don't, so there is nothing to wait for.
  await page.getByRole("button", { name: "Report" }).click();
  await expect(page.getByTestId("single")).toHaveText("1");
  await expect(page.getByTestId("double")).toHaveText("0");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("counts two taps", { tag }, async ({ page }) => {
    await open(page);
    const button = page.getByRole("button", { name: "Report" });
    await button.tap();
    await button.tap();
    await expect(page.getByTestId("double")).toHaveText("1");
    await expect(page.getByTestId("single")).toHaveText("0");
  });
});
