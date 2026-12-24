import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/color-swatch-picker.fixture", "body{margin:0}");

const swatch = (page: Page, group: string, number: number) =>
  page
    .getByRole("radiogroup", { name: group })
    .getByRole("radio", { name: `Colour ${number}`, exact: true });

async function boxes(page: Page, group: string) {
  const all = await page.getByRole("radiogroup", { name: group }).getByRole("radio").all();
  return Promise.all(
    all.map(async (one) => {
      const box = await one.boundingBox();
      if (!box) throw new Error("not drawn");
      return box;
    }),
  );
}

test("the down arrow goes to the swatch that is drawn below", async ({ page }) => {
  await open(page);
  await swatch(page, "Rows", 3).click();
  await page.keyboard.press("ArrowDown");
  await expect(swatch(page, "Rows", 10)).toBeChecked();
  await expect(swatch(page, "Rows", 10)).toBeFocused();
  const drawn = await boxes(page, "Rows");
  expect(drawn[9]?.x).toBe(drawn[2]?.x);
  expect(drawn[9]?.y).toBeGreaterThan(drawn[2]?.y ?? 0);
});

test("the left arrow goes left, whichever way people read", async ({ page }) => {
  for (const dir of ["ltr", "rtl"] as const) {
    await open(page, { dir });
    await swatch(page, "Wraps", 3).click();
    await page.keyboard.press("ArrowLeft");
    await expect(swatch(page, "Wraps", dir === "ltr" ? 2 : 4)).toBeChecked();
  }
});

test("the segments of a bar touch", async ({ page }) => {
  await open(page);
  const drawn = await boxes(page, "Bar");
  for (const [index, box] of drawn.entries()) {
    const next = drawn[index + 1];
    if (next) expect(next.x).toBeCloseTo(box.x + box.width, 1);
  }
});

test("a chosen swatch stays under a bar of the page", async ({ page }) => {
  await open(page);
  await swatch(page, "Rows", 3).click();
  const covered = await swatch(page, "Rows", 3).evaluate((node) => {
    const bar = document.createElement("div");
    bar.style.cssText = "position:fixed;inset:0;z-index:1";
    document.body.append(bar);
    const { x, y } = node.getBoundingClientRect();
    return document.elementFromPoint(x + 12, y + 12) === bar;
  });
  expect(covered).toBe(true);
});

test.describe("on a small phone", () => {
  test.use({ viewport: { width: 320, height: 600 } });

  test("rows keep their columns, and room for a finger", async ({ page }) => {
    await open(page);
    const drawn = await boxes(page, "Rows");
    expect(new Set(drawn.map(({ y }) => y)).size).toBe(2);
    for (const { width, height } of [...drawn, ...(await boxes(page, "Wraps"))]) {
      expect(width).toBeGreaterThanOrEqual(24);
      expect(height).toBeGreaterThanOrEqual(24);
    }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBe(320);
  });
});
