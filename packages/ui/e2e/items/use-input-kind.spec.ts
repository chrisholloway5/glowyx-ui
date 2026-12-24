import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-input-kind.fixture");
const tag = "@engines";

test.use({ hasTouch: true });

test("follows the hand from a finger to the mouse to the keyboard", { tag }, async ({ page }) => {
  await open(page);
  const kind = page.getByTestId("kind");
  await expect(kind).toHaveText("nothing");
  const button = page.getByRole("button");
  await button.tap();
  await expect(kind).toHaveText("touch");
  await expect(page.getByTestId("asked")).toHaveText("touch");
  // The browser presses the box as well, with a second click.
  await page.getByText("Agree").tap();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await expect(kind).toHaveText("touch");
  await page.getByText("Agree").click();
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await expect(kind).toHaveText("mouse");
  await page.getByLabel("Name").click();
  await page.keyboard.type("Ada");
  await expect(kind).toHaveText("mouse");
  await page.keyboard.press("Tab");
  await expect(kind).toHaveText("keyboard");
});

test("takes a click without a pointer for the keyboard", async ({ page }) => {
  // As a screen reader sends it: the page hears of no key. This listener is there before the hook's.
  await page.evaluate(() =>
    window.addEventListener("keydown", (event) => event.stopImmediatePropagation(), true),
  );
  await open(page);
  await page.getByRole("button").focus();
  await page.keyboard.press("Shift");
  await expect(page.getByTestId("kind")).toHaveText("nothing");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("asked")).toHaveText("keyboard");
  await expect(page.getByTestId("kind")).toHaveText("keyboard");
});
