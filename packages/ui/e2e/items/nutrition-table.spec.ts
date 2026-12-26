import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/nutrition-table.fixture");

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box;
};

test("where all columns fit, nothing scrolls and Tab doesn't stop", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await openPage(page);
  const scroller = page.locator("#wide [data-slot=table-container]");
  const room = await scroller.evaluate((element) => [
    element.scrollWidth - element.clientWidth,
    element.scrollHeight - element.clientHeight,
  ]);
  expect(room).toEqual([0, 0]);
  await expect(scroller).not.toHaveAttribute("tabindex");
});

test("the names stay in view while the figures scroll", { tag: "@engines" }, async ({ page }) => {
  await openPage(page);
  const narrow = page.locator("#narrow");
  const scroller = narrow.locator("[data-slot=table-container]");
  await scroller.focus();
  await expect(scroller).toBeFocused();
  const name = narrow.getByRole("rowheader", { name: "Protein" });
  const before = await boxOf(name);
  await scroller.evaluate((element) => element.scrollTo(150, 0));
  expect(Math.abs((await boxOf(name)).x - before.x)).toBeLessThan(1.5);
  // It leaves room for the figures beside it.
  expect(before.width).toBeLessThan(140);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`large numbers and long words fit into 220 pixels, ${dir}`, async ({ page }) => {
    await openPage(page);
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, dir);
    const out = await page.locator("#tiles").evaluate((section) => {
      const room = section.getBoundingClientRect();
      const tiles = [...section.querySelectorAll<HTMLElement>("[data-slot=nutrition-tile]")];
      return [
        ...[...section.querySelectorAll<HTMLElement>("*")]
          .filter((each) => !each.closest(".sr-only"))
          .filter((each) => {
            const { left, right, width } = each.getBoundingClientRect();
            return width > 0 && (left < room.left - 1 || right > room.right + 1);
          })
          .map((each) => `${each.tagName} ${each.dataset.slot}`),
        ...tiles
          .filter((each) => each.scrollWidth > each.clientWidth)
          .map((each) => each.textContent),
      ];
    });
    expect(out).toEqual([]);
  });
}

test("five tiles stand in one row where there is room, and none alone elsewhere", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await openPage(page);
  const tiles = page.locator("#row [data-slot=nutrition-tile]");
  const tops = async () =>
    tiles.evaluateAll((all) => all.map((each) => Math.round(each.getBoundingClientRect().top)));
  expect(new Set(await tops()).size).toBe(1);
  await page.setViewportSize({ width: 520, height: 900 });
  const [first, second, third, fourth, fifth] = await tops();
  expect([second, third]).toEqual([first, first]);
  expect(fourth).toBeGreaterThan(first as number);
  expect(fifth).toBe(fourth);
});
