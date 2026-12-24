import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/empty-state.fixture");

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
}

test("a term of 80 letters widens neither the page nor a table", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  const over = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(await over("html")).toBe(0);
  expect(await over("[data-slot=table-container]")).toBe(0);
});

test("two buttons stack in a narrow panel on a wide screen, and nowhere else", async ({ page }) => {
  await open(page);
  const buttons = (id: string) =>
    Promise.all([0, 1].map((at) => box(page.getByTestId(id).getByRole("button").nth(at))));
  const [first, second] = await buttons("narrow");
  expect(second?.y).toBeGreaterThan(first?.bottom ?? 0);
  // The panel's 240px less its padding.
  expect(first?.width).toBeCloseTo(208, 0);
  expect(second?.width).toBeCloseTo(208, 0);

  const wide = await buttons("wide");
  expect(wide[1]?.y).toBe(wide[0]?.y);
  expect(wide[0]?.width).toBeLessThan(200);
});

test("a popup is as wide as the text in it", async ({ page }) => {
  await open(page);
  const text = await box(page.getByTestId("popup").getByRole("heading"));
  expect((await box(page.getByTestId("popup"))).width).toBeGreaterThanOrEqual(text.width + 32);
  expect(text.height).toBeLessThan(24);
});

test("it takes the height that is left, and stands in the middle of it", async ({ page }) => {
  await open(page);
  const column = await box(page.getByTestId("column"));
  const state = await box(page.getByTestId("column").locator("[data-slot=empty-state]"));
  expect(state.height).toBeCloseTo(440, 0);
  expect(state.bottom).toBeCloseTo(column.bottom, 0);
  const title = await box(page.getByTestId("column").getByRole("heading"));
  expect(title.y + title.height / 2).toBeCloseTo(state.y + 220, 0);
});

test("missing parts leave no gap", async ({ page }) => {
  await open(page);
  const alone = await box(page.getByTestId("only-text"));
  const text = await box(page.getByTestId("only-text").locator("p"));
  expect(alone.height).toBeCloseTo(text.height + 48, 0);

  const inline = page.getByTestId("inline");
  const chip = await box(inline.locator("[data-slot=empty-state-media]"));
  const title = await box(inline.getByRole("heading"));
  expect(title.x).toBeCloseTo(chip.right + 16, 0);
  // The two lines stand right under each other beside the higher picture.
  expect((await box(inline.locator("p"))).y - title.bottom).toBeLessThan(8);
  const bare = page.getByTestId("inline-bare");
  expect((await box(bare.getByRole("heading"))).x).toBeCloseTo((await box(bare)).x + 24, 0);
});
