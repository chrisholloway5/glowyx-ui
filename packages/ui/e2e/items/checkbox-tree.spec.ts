import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("checkbox-tree");

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};

test("the head stays in view while the page scrolls, and its boxes stand over theirs", async ({
  page,
}) => {
  await open(page, "Areas");
  const head = page.locator("[data-slot=checkbox-tree-head]");
  const last = page.getByRole("checkbox", { name: "Part 5.1, Approve" });
  await last.evaluate((element) => element.scrollIntoView({ block: "center" }));
  expect((await boxOf(head)).y).toBe(0);
  const [above, below] = [page.getByRole("checkbox", { name: "All, Approve" }), last];
  expect((await boxOf(above)).x).toBeCloseTo((await boxOf(below)).x, 0);
  // Going back up, the focus never stops below the head.
  await last.focus();
  for (let i = 0; i < 80; i += 1) await page.keyboard.press("Shift+Tab");
  await expect(page.locator("[data-slot=checkbox-tree-item] :focus")).toHaveCount(1);
  const focused = await boxOf(page.locator(":focus"));
  const { y, height } = await boxOf(head);
  expect(focused.y).toBeGreaterThan(y + height);
});

test("a press anywhere in a cell ticks it, and Tab goes through the arrows and the boxes", async ({
  page,
}) => {
  await open(page, "Areas");
  const write = page.getByRole("checkbox", { name: "Part 1.1, Write" });
  const cell = await boxOf(page.locator("[data-slot=checkbox-tree-cell]", { has: write }));
  await page.mouse.click(cell.x + 3, cell.y + 3);
  await expect(write).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Part 1.1, Read" })).toBeChecked();

  const list = page.getByRole("group", { name: "List" });
  const arrow = list.getByRole("button", { name: "Parts of Area 1" });
  await arrow.focus();
  await page.keyboard.press("Tab");
  await expect(list.getByRole("checkbox", { name: "Area 1" })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(list.getByRole("checkbox", { name: "Part 1.5" })).toBeChecked();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(list.getByRole("checkbox", { name: "Part 1.5" })).toHaveCount(0);
  await expect(arrow).toBeFocused();
  await expect(list.getByRole("checkbox", { name: "Area 1" })).toBeChecked();
});

test.describe("on a small screen", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("the grid scrolls inside, and the names stay", async ({ page }) => {
    await open(page, "Areas");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const name = page.locator("[data-slot=checkbox-tree-name]", { hasText: "Part 1.1" }).first();
    const before = await boxOf(name);
    const box = page.getByRole("checkbox", { name: "Part 1.1, Approve" });
    await box.focus();
    await expect
      .poll(async () => {
        const { x, width } = await boxOf(box);
        return x + width;
      })
      .toBeLessThanOrEqual(304);
    expect((await boxOf(name)).x).toBeCloseTo(before.x, 0);
    // Going back, the focus doesn't stop below the names either.
    for (let i = 0; i < 3; i += 1) await page.keyboard.press("Shift+Tab");
    const first = page.getByRole("checkbox", { name: "Part 1.1, Read" });
    await expect(first).toBeFocused();
    await expect.poll(async () => (await boxOf(first)).x).toBeGreaterThan(before.x + before.width);
    await box.focus();
    // Opaque: what scrolls below a name can't be seen through it.
    const { x, y } = await boxOf(name);
    const hit = await page.evaluate(
      ([left, top]) =>
        document
          .elementFromPoint(left as number, top as number)
          ?.closest("[data-slot=checkbox-tree-name]")?.textContent,
      [x + 100, y + 12],
    );
    expect(hit).toBe("Part 1.1");
  });
});

test("the arrow of an open branch points down, from right to left too", async ({ page }) => {
  // While it still turns, it would pass on its way.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Areas");
  const arrow = page.getByRole("button", { name: "Parts of Area 1" }).last();
  // Where the tip of the arrow, which is drawn pointing to the right, is on the page.
  const tip = () =>
    arrow.locator("svg").evaluate((svg) => {
      const { rotate, scale } = getComputedStyle(svg);
      const [x = 1] = scale === "none" ? [1] : scale.split(" ").map(Number);
      const turn = ((rotate === "none" ? 0 : Number.parseFloat(rotate)) * Math.PI) / 180;
      return [Math.round(x * Math.cos(turn)), Math.round(x * Math.sin(turn))].map(
        (each) => each + 0,
      );
    });
  await expect.poll(tip).toEqual([0, 1]);
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await expect.poll(tip).toEqual([0, 1]);
  await arrow.click();
  await expect.poll(tip).toEqual([-1, 0]);
});
