import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/segmented-control.fixture");

const highlight = (page: Page) =>
  page
    .getByRole("radiogroup", { name: "Period" })
    .locator("[data-checked] > [data-slot=segmented-control-highlight]");
const slides = (locator: Locator) => locator.evaluate((node) => node.getAnimations().length);
const box = async (locator: Locator) => {
  const { x = 0, y = 0, width = 0, height = 0 } = (await locator.boundingBox()) ?? {};
  return [x, y, width, height].map(Math.round);
};

test("the highlight slides to what a person chooses, and only then", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect(await slides(highlight(page))).toBe(0);

  // Both in one go, so that a slow machine still finds it on its way.
  const [count, left] = await page.getByRole("radio", { name: "Week" }).evaluate(async (item) => {
    const day = item.parentElement?.firstElementChild;
    const start = day?.getBoundingClientRect().left ?? 0;
    (item as HTMLElement).click();
    await new Promise((resolve) => setTimeout(resolve));
    const node = item.querySelector("[data-slot=segmented-control-highlight]") as HTMLElement;
    const [slide] = node.getAnimations();
    if (!slide) return [0, Number.NaN];
    slide.pause();
    slide.currentTime = 0;
    const left = node.getBoundingClientRect().left - start;
    slide.finish();
    return [1, left];
  });
  expect(count).toBe(1);
  expect(Math.abs(left ?? 0)).toBeLessThan(1);

  await page.getByRole("button", { name: "From code" }).click();
  await expect(page.getByRole("radio", { name: "Month" })).toBeChecked();
  expect(await slides(highlight(page))).toBe(0);
});

test("the highlight fits its segment, also after the text changes", async ({ page }) => {
  await open(page);
  const week = page.getByRole("radio", { name: /week/i });
  await week.click();
  await page.getByRole("button", { name: "Longer" }).click();
  await expect.poll(() => slides(highlight(page))).toBe(0);
  expect(await box(highlight(page))).toEqual(await box(week));
});

test("the chosen one of a row that scrolls is in view", async ({ page }) => {
  await open(page);
  const group = page.getByRole("radiogroup", { name: "Month" });
  const inView = async (name: string) => {
    const [left = 0, , width = 0] = await box(group);
    const [x = 0, , itemWidth = 0] = await box(group.getByRole("radio", { name }));
    return x >= left - 1 && x + itemWidth <= left + width + 1;
  };
  await expect.poll(() => inView("August")).toBe(true);
  await group.getByRole("radio", { name: "August" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("radio", { name: "January" })).toBeChecked();
  await expect.poll(() => inView("January")).toBe(true);
});
