import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/sample-people.fixture");

test("a name of 34 letters keeps inside 8rem, and a stop of Tab shows it whole", async ({
  page,
}) => {
  await open(page);
  const box = page.getByTestId("narrow");
  const line = box.locator("[data-slot=person-line]");
  const [outer, inner] = [await box.boundingBox(), await line.boundingBox()];
  expect(outer?.width).toBe(128);
  expect(inner?.width).toBeLessThanOrEqual(128);
  expect(await box.evaluate((element) => element.scrollWidth)).toBe(128);

  const name = box.locator("[data-slot=truncate][data-cut]").first();
  await expect(name).toHaveText("Wilhelmina Rautenbach-Oosterhuizen");
  // The keyboard, not focus(): only a stop of Tab opens a tooltip.
  await name.evaluate((element) => element.focus());
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  // The tooltip that the stop between opened may still be on its way out.
  await expect(page.locator("[data-slot=tooltip-content][data-open]")).toHaveText(
    /^Wilhelmina Rautenbach-Oosterhuizen$/,
  );
});
