import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./pending-value.fixture.js";

const open = fixture("../items/pending-value.fixture");

test("takes more lines in a narrow cell and pushes nothing", async ({ page }) => {
  await open(page);
  const cell = page.getByRole("cell");
  expect(await cell.evaluate((each) => each.scrollWidth - each.clientWidth)).toBe(0);
  const box = await page.getByTestId("table").boundingBox();
  expect(box?.width).toBeLessThanOrEqual(161);
});
