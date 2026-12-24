import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/small-multiples.fixture");

const panels = (page: Page) => page.locator("[data-panel]");
/** The places in the list of the panels whose axis can be seen. */
const withAxis = (page: Page, which: "value" | "index") =>
  panels(page).evaluateAll(
    (all, slot) =>
      all.flatMap((panel, i) => {
        const axis = panel.querySelector(`[data-slot="small-multiples-${slot}-axis"]`);
        return axis && getComputedStyle(axis).visibility === "visible" ? [i] : [];
      }),
    which,
  );

for (const { width, values, names } of [
  // Three in a row, and one alone in the last.
  { width: 700, values: [0, 3, 6], names: [4, 5, 6] },
  { width: 480, values: [0, 2, 4, 6], names: [5, 6] },
  { width: 320, values: [0, 1, 2, 3, 4, 5, 6], names: [6] },
]) {
  test(`numbers stand at each row and names below each column, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await expect(panels(page)).toHaveCount(7);
    expect(await withAxis(page, "value")).toEqual(values);
    expect(await withAxis(page, "index")).toEqual(names);
    for (const panel of await panels(page).all()) {
      expect((await panel.boundingBox())?.width).toBeGreaterThanOrEqual(160);
    }
  });
}

test("the names hang below the lowest panel of each column, and inside the chart", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await open(page);
  const axis = await panels(page).nth(6).locator('[data-slot$="index-axis"]').boundingBox();
  const figure = await page.getByRole("figure", { name: "Orders by city" }).first().boundingBox();
  if (!axis || !figure) throw new Error("There is no axis.");
  expect(axis.y + axis.height).toBeLessThanOrEqual(figure.y + figure.height + 1);
});

test("a pointer in one panel shows its month in all, and a press picks the panel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await open(page);
  const plot = await panels(page).nth(4).locator('[data-slot$="-plot"]').boundingBox();
  if (!plot) throw new Error("There is no plot.");
  await page.mouse.move(plot.x + 3, plot.y + 30);
  await expect(page.locator('[data-slot="small-multiples-guide"]')).toHaveCount(7);
  await expect(page.locator('[data-slot="small-multiples-row"]')).toHaveText("Jan");
  await page.mouse.click(plot.x + 3, plot.y + 30);
  await expect(panels(page).nth(4)).toHaveAttribute("data-selected", "");
});

test("Down brings the next panel into view", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 });
  await open(page);
  await page.keyboard.press("Tab");
  await expect(panels(page).nth(0)).toBeInViewport({ ratio: 1 });
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowDown");
  await expect(panels(page).nth(6)).toBeInViewport({ ratio: 1 });
  await expect(panels(page).nth(0)).not.toBeInViewport();
});
