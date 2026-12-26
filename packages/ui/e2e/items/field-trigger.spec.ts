import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";
import { seenFromLeft } from "./page.js";

const open = fixture("../items/field-trigger.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};

for (const dir of ["ltr", "rtl"] as const) {
  test(`stands beside a select as its twin, in ${dir}`, async ({ page }) => {
    await open(page, { dir });
    for (const size of ["sm", "md", "lg"]) {
      const select = page.getByRole("combobox", { name: `select ${size}` });
      const theirs = await box(select);
      const theirArrow = await box(select.locator("svg").last());
      for (const kind of ["text", "chips"]) {
        const trigger = page.getByRole("combobox", { name: `${kind} ${size}` });
        const ours = await box(trigger);
        const arrow = await box(trigger.locator("svg").last());
        expect(ours.height, `${kind} ${size}`).toBeCloseTo(theirs.height, 0);
        expect(ours.width).toBeCloseTo(theirs.width, 0);
        expect(Math.abs(arrow.x - theirArrow.x)).toBeLessThan(1);
        expect(arrow.y - ours.y).toBeCloseTo(theirArrow.y - theirs.y, 0);
      }
    }
  });
}

test("the plus stands before its number from right to left too", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const trigger = page.getByRole("combobox", { name: "chips md" });
  expect(await seenFromLeft(trigger.locator("[data-slot=field-trigger-more]"))).toMatch(/^\+\d$/);
});

test("its popup is as wide as the field, and the clear button opens nothing", async ({ page }) => {
  await open(page);
  const trigger = page.getByRole("combobox", { name: "Color" });
  const frame = await box(page.locator("[data-slot=field-trigger-frame]").first());
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  const popup = page.getByRole("dialog", { name: "Colors" });
  // It grows as it opens.
  await expect.poll(async () => (await box(popup)).width).toBeCloseTo(frame.width, 0);
  expect((await box(popup)).x).toBeCloseTo(frame.x, 0);
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await page.getByRole("button", { name: "Clear Color" }).click();
  await expect(trigger).toHaveText("Choose a color");
  await expect(trigger).toBeFocused();
  await expect(popup).toHaveCount(0);
});

test("an amount and its placeholder both stand at the end", async ({ page }) => {
  await open(page);
  for (const name of ["Sum", "No sum"]) {
    const trigger = page.getByRole("combobox", { name, exact: true });
    const value = await box(trigger.locator("[data-slot=field-trigger-value]"));
    const text = await box(trigger.locator("[data-slot=field-trigger-value] > span"));
    expect(text.x + text.width, name).toBeCloseTo(value.x + value.width, 0);
    expect(text.x - value.x, name).toBeGreaterThan(50);
  }
});
