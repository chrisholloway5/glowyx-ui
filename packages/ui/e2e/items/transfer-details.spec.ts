import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/transfer-details.fixture");

test("on a phone the code waits behind its button, and paper shows it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPage(page);
  const code = page.locator("[data-slot=transfer-details-drawing]");
  await expect(code).toBeHidden();
  await page.getByRole("button", { name: "Show the code to scan" }).focus();
  await page.keyboard.press("Enter");
  await expect(code).toBeVisible();
  await page.getByRole("button", { name: "Hide the code" }).click();
  await expect(code).toBeHidden();

  await page.emulateMedia({ media: "print" });
  await expect(code).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(0);
});

test("with room, the code stands beside the rows and needs no button", async ({ page }) => {
  await page.setViewportSize({ width: 760, height: 800 });
  await openPage(page);
  const code = page.locator("[data-slot=transfer-details-drawing]");
  await expect(code).toBeVisible();
  await expect(page.getByRole("button", { name: "Show the code to scan" })).toBeHidden();
  const [image, rows] = [
    await code.boundingBox(),
    await page.locator("[data-slot=transfer-details-rows]").boundingBox(),
  ];
  expect(image?.width).toBe(160);
  expect(image?.x).toBeGreaterThan((rows?.x ?? 0) + (rows?.width ?? 0));
  // The IBAN stays on one line there.
  const iban = page.getByText("DE89 3704 0044 0532 0130 00");
  expect((await iban.boundingBox())?.height).toBeLessThan(30);
});
