import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/matrix-cells.fixture");

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't there.");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};
const chart = (page: Page, name: string) => page.getByTestId(name);
const part = (page: Page, name: string, slot: string) =>
  chart(page, name).locator(`[data-slot=matrix-${slot}]`);
const slider = (page: Page, name: string) => page.getByRole("slider", { name });

for (const dir of ["ltr", "rtl"] as const) {
  test(`holds the names in view while the cells scroll, ${dir}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 700, height: 700 });
    await open(page, { dir });
    const matrix = part(page, "Services", "matrix");
    const row = part(page, "Services", "row-name").nth(12);
    const column = part(page, "Services", "column-name").nth(20);
    const [rowAt, columnAt] = [await boxOf(row), await boxOf(column)];
    await matrix.evaluate(
      (box, sign) => {
        box.scrollLeft = 150 * sign;
        box.scrollTop = 100;
      },
      dir === "rtl" ? -1 : 1,
    );
    const [rowNow, columnNow] = [await boxOf(row), await boxOf(column)];
    // Two pixels of room for the outline are scrolled away.
    expect(Math.abs(rowNow.x - rowAt.x)).toBeLessThanOrEqual(2);
    expect(rowAt.y - rowNow.y).toBeCloseTo(100, 0);
    expect(Math.abs(columnNow.y - columnAt.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(columnNow.x - columnAt.x)).toBeCloseTo(150, 0);
    // What scrolls below them doesn't show through.
    const surface = (locator: Locator) =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(await surface(row)).not.toBe("rgba(0, 0, 0, 0)");
    expect(await surface(part(page, "Services", "head"))).toBe(await surface(row));
  });

  test(`goes with the arrows as the picture lies, and keeps the cell in view, ${dir}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 400, height: 700 });
    await open(page, { dir });
    const [ahead, back] = dir === "ltr" ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
    const cursor = slider(page, "Services");
    const active = part(page, "Services", "active");
    /** Whether the cell lies in the box, and neither below the names nor below the head. */
    const inView = async () => {
      const [cell, box] = [await boxOf(active), await boxOf(part(page, "Services", "matrix"))];
      const corner = await boxOf(part(page, "Services", "corner"));
      expect(cell.y).toBeGreaterThanOrEqual(corner.bottom - 0.5);
      expect(cell.bottom).toBeLessThanOrEqual(box.bottom + 0.5);
      if (dir === "ltr") {
        expect(cell.x).toBeGreaterThanOrEqual(corner.right - 0.5);
        expect(cell.right).toBeLessThanOrEqual(box.right + 0.5);
      } else {
        expect(cell.right).toBeLessThanOrEqual(corner.x + 0.5);
        expect(cell.x).toBeGreaterThanOrEqual(box.x - 0.5);
      }
    };
    await cursor.focus();
    const start = await boxOf(active);
    await cursor.press(ahead);
    await expect(cursor).toHaveAttribute("aria-valuetext", /^service-1, service-2:/);
    const next = await boxOf(active);
    expect(Math.sign(next.x - start.x)).toBe(dir === "ltr" ? 1 : -1);
    await cursor.press("Control+End");
    await expect(cursor).toHaveAttribute("aria-valuetext", /^service-60, service-60:/);
    await inView();
    for (let i = 0; i < 25; i++) await cursor.press(back);
    await expect(cursor).toHaveAttribute("aria-valuetext", /^service-60, service-35:/);
    await inView();
    await cursor.press("Home");
    for (let i = 0; i < 8; i++) await cursor.press("PageUp");
    await expect(cursor).toHaveAttribute("aria-valuetext", /^service-12, service-1:/);
    await inView();
  });

  test(`finds the cell under the mouse, among elements and among shapes, ${dir}`, async ({
    page,
  }) => {
    await open(page, { dir });
    for (const [name, row, column, columns] of [
      ["Orders by hour", 3, 14, 24],
      ["Services", 4, 9, 60],
    ] as const) {
      await part(page, name, "matrix").scrollIntoViewIfNeeded();
      const at = await boxOf(part(page, name, "row").nth(row));
      // A name may be wider than its column, so the place comes from the row.
      const share = (column + 0.5) / columns;
      const x = at.x + at.width * (dir === "rtl" ? 1 - share : share);
      await page.mouse.move(x, at.y + at.height / 2);
      const active = part(page, name, "active");
      await expect(active).toHaveCount(1);
      const cell = await boxOf(active);
      expect(Math.abs(cell.x + cell.width / 2 - x), name).toBeLessThan(2);
      expect(Math.abs(cell.y - at.y), name).toBeLessThan(2);
    }
    // Over a name there is no cell.
    await part(page, "Services", "row-name").nth(2).hover();
    await expect(part(page, "Services", "active")).toHaveCount(0);
  });
}

test("a press picks a cell and leaves the focus where it was", async ({ page }) => {
  await open(page);
  await slider(page, "Guesses").focus();
  await part(page, "Guesses", "cell").nth(5).click();
  await expect(part(page, "Guesses", "picked")).toHaveCount(1);
  await expect(slider(page, "Guesses")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(slider(page, "Guesses")).toHaveAttribute("aria-valuetext", "Fox, Dog: 1");
});

test("no matrix is a stop of its own or makes the page wider", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const stops: (string | null)[] = [];
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press("Tab");
    stops.push(
      await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? null),
    );
  }
  expect(stops).toEqual([
    ...["Orders by hour", "Guesses", "Punch card", "Lower", "Upper", "Services", "Long names"],
    ...["Few rows", "Many rows"],
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("rows share the height, and scroll below the names where it is too low", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const plot = await boxOf(part(page, "Few rows", "plot"));
  const last = await boxOf(part(page, "Few rows", "cell").last());
  // But for the two pixels of room for the outline.
  expect(plot.bottom - last.bottom).toBeCloseTo(2, 0);
  expect(last.height).toBeGreaterThan(30);

  const matrix = part(page, "Many rows", "matrix");
  const head = part(page, "Many rows", "head");
  const before = await boxOf(head);
  expect((await boxOf(part(page, "Many rows", "cell").first())).height).toBeCloseTo(16, 0);
  await matrix.evaluate((box) => {
    box.scrollTop = box.scrollHeight;
  });
  expect(await matrix.evaluate((box) => box.scrollTop)).toBeGreaterThan(100);
  expect(Math.abs((await boxOf(head)).y - before.y)).toBeLessThanOrEqual(2);
});

test("gives names a third of the width at most, and never cells below their least", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  for (const name of ["Orders by hour", "Services", "Long names"]) {
    const plot = await boxOf(part(page, name, "plot"));
    const names = await boxOf(part(page, name, "row-name").first());
    expect(names.width, name).toBeGreaterThan(30);
    expect(names.width, name).toBeLessThanOrEqual(plot.width / 3 + 1);
  }
  const cell = await boxOf(part(page, "Orders by hour", "cell").first());
  expect(cell.width).toBeCloseTo(24, 0);
  expect(cell.height).toBeCloseTo(24, 0);
});

test("leaves names out before it turns them, and shows none cut", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await open(page);
  const names = part(page, "Punch card", "column-name");
  const shown = names.and(page.locator(":not([data-hidden])"));
  await expect(shown).toHaveCount(24);
  await page.setViewportSize({ width: 700, height: 700 });
  await expect(shown).toHaveCount(12);
  const cut = await shown.evaluateAll(
    (all) => all.filter((name) => name.scrollWidth > name.clientWidth + 1).length,
  );
  expect(cut).toBe(0);
  // Of 60 names in narrow columns all stand upright. In a narrow font every third would fit as it is.
  await open(page, { host: "body{font-family:Arial!important}" });
  const upright = part(page, "Services", "column-name").first();
  expect(await upright.evaluate((name) => getComputedStyle(name).writingMode)).toBe("vertical-rl");
});

test("cells keep their shape, and values show only where there is room", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await open(page);
  const cell = part(page, "Orders by hour", "cell").first();
  const { width, height } = await boxOf(cell);
  expect(width).toBeGreaterThan(30);
  expect(height).toBeCloseTo(width, 0);
  const wide = await boxOf(part(page, "Guesses", "cell").first());
  expect(wide.width / wide.height).toBeCloseTo(1.6, 1);
  const value = part(page, "Lower", "value").first();
  await expect(value).toBeVisible();
  await page.setViewportSize({ width: 260, height: 700 });
  await expect(value).toBeHidden();
  await expect(part(page, "Guesses", "value").first()).toBeVisible();
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active", viewport: { width: 320, height: 700 } });

  test("cells have a line and always their value", async ({ page }) => {
    await open(page);
    const cell = part(page, "Lower", "cell").first();
    await expect(cell.locator("[data-slot=matrix-value]")).toBeVisible();
    expect(await cell.evaluate((element) => getComputedStyle(element).borderTopWidth)).toBe("1px");
    const [text, box] = [await boxOf(cell.locator("[data-slot=matrix-value]")), await boxOf(cell)];
    expect(text.width).toBeLessThanOrEqual(box.width);
  });
});
