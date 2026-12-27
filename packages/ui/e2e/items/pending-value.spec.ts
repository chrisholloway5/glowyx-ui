import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./pending-value.fixture.js";

const open = fixture("../items/pending-value.fixture");

test("takes more lines in a narrow cell and pushes nothing", async ({ page }) => {
  await open(page);
  const cell = page.getByRole("cell").first();
  expect(await cell.evaluate((each) => each.scrollWidth - each.clientWidth)).toBe(0);
  const box = await page.getByTestId("table").boundingBox();
  expect(box?.width).toBeLessThanOrEqual(161);
});

test("one above the other, each line follows the side of its cell", async ({ page }) => {
  await open(page);
  const ends = await page
    .getByRole("cell")
    .last()
    .evaluate((cell) => {
      const right = (part: string) =>
        cell.querySelector(`[data-slot=${part}]`)?.getBoundingClientRect().right ?? 0;
      const top = (part: string) =>
        cell.querySelector(`[data-slot=${part}]`)?.getBoundingClientRect().top ?? 0;
      return {
        cell: cell.getBoundingClientRect().right,
        value: right("pending-value-current"),
        button: cell.querySelector("button")?.getBoundingClientRect().right ?? 0,
        isBelow: top("pending-value-pending") > top("pending-value-current"),
      };
    });
  expect(ends.cell - ends.value).toBeLessThan(3);
  expect(ends.cell - ends.button).toBeLessThan(3);
  expect(ends.isBelow).toBe(true);
});

test("the value takes the focus when the yes comes while the details are open", async ({
  page,
}) => {
  await open(page);
  const box = page.getByTestId("approved");
  await box.getByRole("button").click();
  await expect(page.getByRole("dialog")).toBeFocused();
  await page.evaluate(() => window.dispatchEvent(new Event("approve")));
  await expect(box.getByRole("button")).toHaveCount(0);
  await expect(box.locator("[data-slot=pending-value-current]")).toBeFocused();
});
