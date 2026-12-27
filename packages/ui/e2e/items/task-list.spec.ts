import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("task-list");

const row = (page: Page, title: string) =>
  page.getByRole("listitem").filter({
    has: page
      .locator("[data-slot=link-overlay], [data-slot=task-list-title]")
      .filter({ hasText: title }),
  });
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
const status = (item: Locator) => item.locator("[data-slot=task-list-status]");

test("a press anywhere on a row opens its part, and on a blocked one nothing", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Wide");
  for (const [title, hash] of [
    ["Contact details", "#contact"],
    ["Opening hours", "#hours"],
  ] as const) {
    const box = await boxOf(row(page, title));
    expect(box.height).toBeGreaterThanOrEqual(48);
    // Between the title and the state, and at the very bottom.
    await page.mouse.click(box.x + box.width / 2, box.bottom - 3);
    await expect(page).toHaveURL(new RegExp(`${hash}$`));
  }
  const box = await boxOf(row(page, "Costs"));
  await page.mouse.click(box.x + 5, box.y + 24);
  await expect(page).toHaveURL(/#hours$/);
});

test("the state stands at the end of the row, level with the title", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Wide");
  for (const title of ["Contact details", "Your plan"]) {
    const item = row(page, title);
    const [whole, word, mark] = [
      await boxOf(item),
      await boxOf(item.getByRole("link")),
      await boxOf(status(item)),
    ];
    expect(whole.right - mark.right).toBeLessThan(10);
    expect(Math.abs(word.y + word.height / 2 - (mark.y + mark.height / 2))).toBeLessThan(3);
  }
});

test("in a narrow box the state stands below the title, and nothing sticks out", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Narrow");
  for (const title of ["Donau", "Hat"]) {
    const item = row(page, title);
    const [whole, words, mark] = [
      await boxOf(item),
      await boxOf(item.locator("[data-slot=task-list-text]")),
      await boxOf(status(item)),
    ];
    expect(mark.y).toBeGreaterThanOrEqual(words.bottom);
    expect(Math.abs(mark.x - words.x)).toBeLessThan(2);
    expect(words.right).toBeLessThanOrEqual(whole.right + 1);
    expect(mark.right).toBeLessThanOrEqual(whole.right + 1);
  }
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBe(0);
});

test("focus goes round the row, inside a card's edge", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Its Tab passes by links");
  await open(page, "Cards");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Contact details" })).toBeFocused();
  const ring = await row(page, "Contact details").evaluate((item) => {
    const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(item);
    return { outlineStyle, outlineWidth, outlineOffset };
  });
  expect(ring).toEqual({ outlineStyle: "solid", outlineWidth: "3px", outlineOffset: "-3px" });
  // The blocked part is text, and Tab passes it over.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Opening hours" })).toBeFocused();
});

test("numbers the parts through both groups", async ({ page }) => {
  await open(page, "Cards");
  const counters = page.locator("[data-slot=task-list-number]");
  await expect(counters).toHaveCount(4);
  // The numbers are drawn by the style sheet. All are equally wide, so that the titles stand in line.
  const lefts = await page
    .locator("[data-slot=task-list-words]")
    .evaluateAll((words) => words.map((word) => Math.round(word.getBoundingClientRect().left)));
  expect(new Set(lefts).size).toBe(1);
});
