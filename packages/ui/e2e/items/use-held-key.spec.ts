import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-held-key.fixture");
const tag = "@engines";

test("follows Shift through a press and a drag, also in a field", { tag }, async ({ page }) => {
  await open(page);
  const shift = page.getByTestId("shift");
  await page.getByLabel("Name").focus();
  await page.keyboard.down("Shift");
  await expect(shift).toHaveText("true");
  await page.keyboard.press("A");
  await page.mouse.move(50, 50);
  await page.mouse.down();
  await page.mouse.move(90, 90);
  await page.mouse.up();
  await expect(shift).toHaveText("true");
  await page.keyboard.up("Shift");
  await expect(shift).toHaveText("false");
  await expect(page.getByTestId("changes")).toHaveText("2");
});

test("mends itself at a move when the keyup never came", async ({ page }) => {
  await open(page);
  await page.evaluate(() =>
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Shift", shiftKey: true, bubbles: true }),
    ),
  );
  await expect(page.getByTestId("shift")).toHaveText("true");
  await page.mouse.move(60, 60);
  await expect(page.getByTestId("shift")).toHaveText("false");
});

test("counts Space only while the focus is in the target, and in no field", { tag }, async ({
  page,
}) => {
  await open(page);
  const space = page.getByTestId("space");
  await page.getByRole("button", { name: "Outside" }).focus();
  await page.keyboard.down("Space");
  await expect(space).toHaveText("false");
  await page.keyboard.up("Space");
  await page.getByRole("button", { name: "Inside" }).focus();
  await page.keyboard.down("Space");
  await expect(space).toHaveText("true");
  await page.keyboard.up("Space");
  await expect(space).toHaveText("false");
  await page.getByLabel("Name").focus();
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Name")).toHaveValue(" ");
  await expect(space).toHaveText("false");
});
