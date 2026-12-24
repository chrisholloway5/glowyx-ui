import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/stat.fixture");

const rect = (locator: Locator) =>
  locator.evaluate((el) => {
    const { left, right, top, bottom, width, height } = el.getBoundingClientRect();
    return { left, right, top, bottom, width, height };
  });

for (const width of [140, 170, 220, 420]) {
  test(`a figure of any length fits a tile of ${width}px`, async ({ page }) => {
    await open(page);
    const values = page.getByTestId(`tiles-${width}`).locator("[data-slot=stat-value]");
    await expect(values).toHaveCount(4);
    for (const value of await values.all()) {
      const box = await rect(value);
      const shown = value.locator("[data-slot=stat-figure] > span:visible");
      await expect(shown).toHaveCount(1);
      const figure = await rect(shown);
      expect(figure.right, await shown.innerText()).toBeLessThanOrEqual(box.right + 0.5);
      expect(figure.width).toBeGreaterThan(20);
      // The baseline is the same at every size.
      expect(box.height).toBeCloseTo(36, 0);
    }
  });
}

test("a unit of several words and a long word stay inside", async ({ page }) => {
  await open(page);
  const tile = page.getByTestId("long-words");
  const edge = (await rect(tile)).right;
  const short = tile.locator("[data-slot=stat-figure-short]");
  await expect(short).toBeVisible();
  expect((await rect(short)).right).toBeLessThanOrEqual(edge);
  expect((await rect(tile.locator("[data-slot=stat-change-from]"))).right).toBeLessThanOrEqual(
    edge,
  );
});

test("a long figure is short in a narrow tile, and whole in a wide one", async ({ page }) => {
  await open(page);
  const million = (width: number) =>
    page.getByTestId(`tiles-${width}`).locator("[data-slot=stat-figure]").nth(2);
  await expect(million(140).locator("[data-slot=stat-figure-short]")).toBeVisible();
  await expect(million(140).locator("[data-slot=stat-figure-short]")).toHaveText("$1.2M");
  await expect(million(420).locator("[data-slot=stat-figure-short]")).toBeHidden();
  await expect(million(420).locator("[data-slot=stat-figure-full]")).toHaveCSS("font-size", "30px");
});

test("keeps its width in a row that goes by its content", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const figure = page.getByTestId("in-a-row").locator("[data-slot=stat-figure-full]");
  await expect(figure).toHaveCSS("font-size", "30px");
  expect((await rect(page.getByTestId("in-a-row"))).width).toBeLessThan(140);
});

test("loading keeps every size and hides what was there", async ({ page }) => {
  await open(page);
  const stat = page.getByTestId("loading");
  const before = await rect(stat);
  const chart = await rect(stat.locator("[data-slot=stat-chart]"));
  await page.getByRole("button", { name: "Load" }).click();
  await expect(stat).toHaveAttribute("aria-busy", "true");
  expect(await rect(stat)).toEqual(before);
  expect(await rect(stat.locator("[data-slot=stat-chart]"))).toEqual(chart);
  await expect(stat.getByText("Without returns")).toBeHidden();
  await expect(stat.getByText("Orders")).toBeVisible();
});

test("a figure stands at the start from right to left too", async ({ page }) => {
  await open(page);
  const stat = page.getByTestId("rtl");
  const figure = await rect(stat.locator("[data-slot=stat-figure-full]"));
  expect(figure.right).toBeCloseTo((await rect(stat)).right, 0);
});

test("figures stand on one line also where a tile has no change", async ({ page }) => {
  await open(page);
  const values = await page.getByTestId("uneven").locator("[data-slot=stat-value]").all();
  const [one, two, three] = await Promise.all(values.map(rect));
  expect(one?.top).toBeCloseTo(two?.top ?? 0, 0);
  expect(three?.top).toBeCloseTo(two?.top ?? 0, 0);
});

test("a group keeps figures on one line, and a last tile as wide as the others", async ({
  page,
}) => {
  await open(page);
  const group = page.getByTestId("group");
  const values = await group.locator("[data-slot=stat-value]").all();
  const [one, two, three] = await Promise.all(values.map(rect));
  expect(two?.top).toBeCloseTo(one?.top ?? 0, 0);
  expect(three?.top).toBeCloseTo(one?.top ?? 0, 0);
  const items = await Promise.all((await group.getByRole("listitem").all()).map(rect));
  expect(items[2]?.top).toBeCloseTo(items[0]?.top ?? 0, 0);
  expect(items[3]?.top).toBeCloseTo((items[0]?.bottom ?? 0) - 1, 0);
  expect(items[3]?.width).toBeCloseTo(items[0]?.width ?? 0, 0);
});
