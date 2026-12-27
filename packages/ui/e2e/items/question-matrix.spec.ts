import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("question-matrix");

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};

test("a press anywhere in a cell chooses, below the word that the head shows", async ({ page }) => {
  await open(page, "Work");
  const work = page.getByRole("group", { name: "Work" });
  const agree = work
    .getByRole("radiogroup", { name: "Statement 2", exact: true })
    .getByRole("radio", { name: "Agree", exact: true });
  const cell = await boxOf(agree.locator("xpath=ancestor::label"));
  expect(cell.height).toBeGreaterThanOrEqual(47);
  await page.mouse.click(cell.x + 3, cell.y + 3);
  await expect(agree).toBeChecked();
  const head = await boxOf(
    page.locator("[data-slot=question-matrix-column]", { hasText: /^Agree$/ }).first(),
  );
  const mark = await boxOf(agree);
  expect(mark.x + mark.width / 2).toBeCloseTo(head.x + head.width / 2, 0);
});

test("turning the page keeps the answers, the focus and the names", async ({ page }) => {
  await open(page, "Work");
  const heads = page.locator("[data-slot=question-matrix-head]");
  await expect(heads.first()).toBeVisible();
  const third = page.getByRole("radiogroup", { name: "Statement 3", exact: true });
  const neither = third.getByRole("radio", { name: "Neither" });
  await neither.click();
  const words = third.locator("[data-slot=question-matrix-word]").first();
  expect((await boxOf(words)).width).toBeLessThanOrEqual(1);
  const names = await third.ariaSnapshot();

  await page.setViewportSize({ width: 320, height: 640 });
  await expect(heads.first()).toBeHidden();
  expect((await boxOf(words)).width).toBeGreaterThan(80);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(neither).toBeChecked();
  await expect(neither).toBeFocused();
  expect(await third.ariaSnapshot()).toBe(names);
  // Each answer has the whole width.
  const cell = await boxOf(third.locator("[data-slot=question-matrix-cell]").first());
  expect(cell.width).toBeGreaterThan(250);
  expect(cell.height).toBeGreaterThanOrEqual(43);
});

test("the head stays, and the first row that isn't answered is in view below it", async ({
  page,
}) => {
  await open(page, "Work");
  for (const name of ["Statement 1", "Statement 2"]) {
    await page
      .getByRole("radiogroup", { name, exact: true })
      .getByRole("radio", { name: "Neither" })
      .click();
  }
  await page.evaluate(() => window.scrollTo(0, 700));
  const head = page.locator("[data-slot=question-matrix-head]").first();
  expect((await boxOf(head)).y).toBe(0);
  await page.getByRole("button", { name: "Send" }).click();
  const third = page.getByRole("radiogroup", { name: "Statement 3", exact: true });
  const first = third.getByRole("radio", { name: "Strongly disagree" });
  await expect(first).toBeFocused();
  await expect(third).toHaveAccessibleDescription("This needs an answer");
  await expect(page.getByText("18 of 20 still need an answer").first()).toBeAttached();
  await expect
    .poll(async () => {
      const { y, height } = await boxOf(head);
      return (await boxOf(first)).y - (y + height);
    })
    .toBeGreaterThan(0);
  await page.keyboard.press("ArrowRight");
  await expect(third.getByRole("radio", { name: "Disagree", exact: true })).toBeChecked();
  await expect(third).not.toHaveAttribute("aria-invalid", "true");
});

test("a long word in a row of fields stays out of the fields", async ({ page }) => {
  await open(page, "Hours");
  const statement = page.locator("[data-slot=question-matrix-statement]");
  const [inside, room] = await statement.evaluate((each) => [each.scrollWidth, each.clientWidth]);
  expect(inside).toBeLessThanOrEqual(room as number);
});
