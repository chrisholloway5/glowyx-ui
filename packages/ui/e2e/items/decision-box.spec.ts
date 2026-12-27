import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./decision-box.fixture.js";

const open = fixture("../items/decision-box.fixture");

test("keeps the buttons where they are when the reason opens, and fits a narrow box", async ({
  page,
}) => {
  await open(page);
  const approve = page.getByRole("button", { name: /^Approve/ });
  const refuse = page.getByRole("button", { name: /^Refuse [^:]*$/ });
  const before = [await approve.boundingBox(), await refuse.boundingBox()];
  await refuse.press("Enter");
  await expect(page.getByRole("radio", { name: "Nobody can cover for this" })).toBeFocused();
  expect([await approve.boundingBox(), await refuse.boundingBox()]).toEqual(before);
  const wide = await page.getByTestId("box").evaluate((box) => box.scrollWidth - box.clientWidth);
  expect(wide).toBe(0);
  await page.keyboard.press("Escape");
  await expect(refuse).toBeFocused();
});

test("shows which button the reason is for", async ({ page }) => {
  await open(page);
  const look = (name: RegExp) =>
    page.getByRole("button", { name }).evaluate((button) => {
      const { backgroundColor, borderTopColor } = getComputedStyle(button);
      return [backgroundColor, borderTopColor];
    });
  const refuse = /^Refuse [^:]*$/;
  expect(await look(refuse)).toEqual(await look(/^Send back/));
  await page.getByRole("button", { name: refuse }).press("Enter");
  await page.mouse.move(0, 0);
  await expect
    .poll(async () => {
      const [pressed, other] = [await look(refuse), await look(/^Send back/)];
      return pressed.filter((color, i) => color !== other[i]).length;
    })
    .toBe(2);
});
