import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/command-snippet.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};

test("one line is as high as a button of its size", async ({ page }) => {
  await open(page);
  for (const [id, height] of [
    ["sm", 32],
    ["md", 40],
    ["lg", 44],
    ["long", 40],
  ] as const) {
    expect((await box(page.locator(`#${id}`))).height, id).toBe(height);
  }
});

test("one press selects the line, without the prompt", async ({ page }) => {
  await open(page);
  await page.locator("#md [data-slot=command-snippet-line]").click();
  expect(await page.evaluate(() => getSelection()?.toString())).toBe("npm ci");
});

test("a long command scrolls beside its button, by keyboard too", async ({ page }) => {
  await open(page);
  const scroller = page.locator("#long [data-slot=command-snippet-box]");
  const button = await box(page.locator("#long [data-slot=copy-button]"));
  const { x, width } = await box(scroller);
  expect(x + width).toBeLessThanOrEqual(button.x);
  await expect(scroller).toHaveAttribute("tabindex", "0");
  await scroller.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect(page.locator("#md [data-slot=command-snippet-box]")).not.toHaveAttribute("tabindex");
});

test("another tab moves nothing below", async ({ page }) => {
  await open(page);
  const root = page.locator("#tabs");
  const before = await box(root);
  await root.getByRole("tab", { name: "long" }).click();
  await expect(root.getByText("npm start")).toBeVisible();
  expect(await box(root)).toEqual(before);
});
