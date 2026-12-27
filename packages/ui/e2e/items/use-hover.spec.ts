import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-hover.fixture");
const tag = "@engines";

test("counts a disabled button", { tag }, async ({ page }) => {
  await open(page);
  const off = page.getByTestId("off");
  await page.getByRole("button", { name: "Cannot be pressed" }).hover({ force: true });
  await expect(off).toHaveText("true");
  await page.getByText("Elsewhere").hover();
  await expect(off).toHaveText("false");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("isn't there after a tap", { tag }, async ({ page }) => {
    await open(page);
    await page.getByTestId("box").tap({ position: { x: 5, y: 5 } });
    await expect(page.getByTestId("over")).toHaveText("false");
  });
});

test("stays true over a child, and is false when the box goes", { tag }, async ({ page }) => {
  await open(page);
  const over = page.getByTestId("over");
  await page.getByTestId("box").hover({ position: { x: 5, y: 5 } });
  await expect(over).toHaveText("true");
  const button = page.getByRole("button", { name: "Take it away" });
  await button.hover();
  await expect(over).toHaveText("true");
  await button.click();
  await expect(over).toHaveText("false");
});
