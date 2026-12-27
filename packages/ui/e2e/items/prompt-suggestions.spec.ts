import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/prompt-suggestions.fixture", "body{margin:0}");
test.use({ viewport: { width: 1000, height: 700 }, contextOptions: { reducedMotion: "reduce" } });

const list = (page: Page, name: string) => page.getByRole("list", { name, exact: true });
const box = async (page: Page, name: string, item: number) => {
  const found = await list(page, name).getByRole("button").nth(item).boundingBox();
  if (!found) throw new Error(`${name} has no button ${item}`);
  return found;
};

for (const dir of ["ltr", "rtl"] as const) {
  test(`Tab brings each chip of a row clear of the edge, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const row = await list(page, "Row").boundingBox();
    const [left, right] = [row?.x ?? 0, (row?.x ?? 0) + (row?.width ?? 0)];
    const last = await box(page, "Row", 4);
    expect(dir === "ltr" ? last.x > right : last.x + last.width < left).toBe(true);
    for (let item = 0; item < 5; item++) {
      await page.keyboard.press("Tab");
      const chip = list(page, "Row").getByRole("button").nth(item);
      await expect(chip).toBeFocused();
      await expect
        .poll(async () => {
          const { x, width } = await box(page, "Row", item);
          // A row scrolls by whole pixels, and a chip has parts of one.
          return x > left - 1 && x + width < right + 1;
        })
        .toBe(true);
    }
  });
}

test("a long question is cut after two lines, and says all of it", async ({ page }) => {
  await open(page);
  const chip = list(page, "Long").getByRole("button").first();
  // Two lines of 20px, the padding and the border.
  expect((await box(page, "Long", 0)).height).toBe(54);
  expect((await box(page, "Long", 1)).height).toBe(36);
  await expect(chip).toHaveAttribute("title", /^Which of the museums.*sit outside\?$/);
  await expect(list(page, "Long").getByRole("button").nth(1)).not.toHaveAttribute("title");
  // In a row it leaves room for a look at the next one.
  expect((await box(page, "Long row", 1)).x).toBeLessThan(16 + 320 - 24);
});

for (const [width, columns] of [
  [1000, 4],
  [900, 2],
  [500, 2],
  [480, 1],
  [320, 1],
] as const) {
  test(`cards stand in ${columns} columns of one height at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await open(page);
    const boxes = await Promise.all([0, 1, 2, 3].map((item) => box(page, "Cards", item)));
    expect(new Set(boxes.map(({ x }) => Math.round(x))).size).toBe(columns);
    expect(new Set(boxes.map(({ height }) => Math.round(height))).size).toBe(1);
  });
}
