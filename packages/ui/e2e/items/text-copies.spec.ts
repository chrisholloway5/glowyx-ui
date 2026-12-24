import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/text-copies.fixture");

test("is read once and selected once", { tag: "@engines" }, async ({ page }) => {
  await open(page, { dir: "rtl" });
  await expect(page.getByRole("heading", { name: "Night train", exact: true })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+a");
  const selected = await page.evaluate(() =>
    getSelection()?.toString().replace(/\s+/g, " ").trim(),
  );
  expect(selected).toBe("Night train");

  // The words keep their order on a page that runs the other way.
  const night = await page.getByText("Night", { exact: true }).boundingBox();
  const train = await page.getByText("train", { exact: true }).boundingBox();
  expect(night?.x).toBeLessThan(train?.x ?? 0);
});
