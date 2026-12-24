import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-fit-scale.fixture");

test("fits the content between the paddings, at every size and without a loop", {
  tag: "@engines",
}, async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", ({ message }) => errors.push(message));
  await open(page);
  const width = () =>
    page
      .getByTestId("content")
      .evaluate((content) => Math.round(content.getBoundingClientRect().width));
  // At once: the first paint has it already.
  expect(await width()).toBe(400);
  for (const [box, fits] of [
    [240, 200],
    [1540, 1500],
  ] as const) {
    await page.getByTestId("box").evaluate((el, width) => {
      el.style.width = `${width}px`;
    }, box);
    await expect.poll(width).toBe(fits);
  }
  expect(errors).toEqual([]);
});
