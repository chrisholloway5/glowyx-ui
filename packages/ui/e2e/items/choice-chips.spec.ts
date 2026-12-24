import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/choice-chips.fixture");

const boxes = (group: Locator) =>
  group.locator("[data-slot=choice-chip]").evaluateAll((all) =>
    all.map((chip) => {
      const { x, y, width, height } = chip.getBoundingClientRect();
      return [x, y, width, height].map((side) => Math.round(side * 10) / 10);
    }),
  );

/** Whether all of the chip is in the part of the row that can be seen. */
const isInView = (chip: Locator) =>
  chip.evaluate((element) => {
    const row = element.closest("[data-slot=choice-chips-row]")?.getBoundingClientRect();
    const { left, right } = element.getBoundingClientRect();
    return !!row && left >= row.left && right <= row.right;
  });

test("choosing a chip moves no other one", async ({ page }) => {
  await open(page);
  const group = page.getByRole("group", { name: "Wrap" });
  const before = await boxes(group);
  await group.getByRole("checkbox", { name: "Oslo" }).click();
  await group.getByRole("checkbox", { name: "Turku" }).click();
  await expect(group.locator("[data-slot=choice-chip][data-checked]")).toHaveCount(2);
  expect(await boxes(group)).toEqual(before);
});

test("a row that scrolls shows the chosen chip, and leaves the page where it is", async ({
  page,
}) => {
  await open(page);
  const group = page.getByRole("radiogroup", { name: "Scroll" });
  const aarhus = group.getByRole("radio", { name: "Aarhus" });
  await expect.poll(() => isInView(aarhus)).toBe(true);
  expect(await isInView(group.getByRole("radio", { name: "Oslo" }))).toBe(false);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await aarhus.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  const oslo = group.getByRole("radio", { name: "Oslo" });
  await expect(oslo).toBeChecked();
  await expect.poll(() => isInView(oslo)).toBe(true);
});

test("the button for the rest moves the focus to the first chip it brings", async ({ page }) => {
  await open(page);
  const group = page.getByRole("radiogroup", { name: "More" });
  await group.getByRole("button", { name: "6 more" }).focus();
  await page.keyboard.press("Enter");
  await expect(group.getByRole("radio", { name: "Lund" })).toBeFocused();
  await expect(group.getByRole("radio")).toHaveCount(9);
});
