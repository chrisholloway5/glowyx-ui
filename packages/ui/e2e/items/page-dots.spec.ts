import { expect, type Locator, type Page, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";

const open = fixture("../items/page-dots.fixture", "body{margin:0}");
test.use({ viewport: { width: 320, height: 480 } });

const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return box;
};
const markIn = (row: Locator) => row.locator("[data-slot=page-dots-mark]");
const dot = (page: Page, at: number) => page.getByRole("button", { name: `Go to ${at} of 20` });

for (const dir of ["ltr", "rtl"] as const) {
  test(`twenty keep the width of seven, and the current one is in view, ${dir}`, async ({
    page,
  }) => {
    await open(page, { dir });
    const row = page.getByTestId("many");
    const before = await boxOf(row);
    expect(before.width).toBe(7 * 24 + 8);
    for (const at of [3, 5, 7]) {
      await dot(page, at).click();
      await expect
        .poll(async () => {
          const [mark, place, frame] = [
            await boxOf(markIn(row)),
            await boxOf(dot(page, at)),
            await boxOf(row),
          ];
          const inside = mark.x >= frame.x && mark.x + mark.width <= frame.x + frame.width;
          return inside && Math.abs(mark.x - place.x) < 1;
        })
        .toBe(true);
    }
    expect(await boxOf(row)).toEqual(before);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

test("the window goes to the dot that has the keyboard's focus, and back again", async ({
  page,
}) => {
  await open(page);
  const row = page.getByTestId("many");
  for (let at = 1; at <= 12; at++) await page.keyboard.press("Tab");
  await expect(dot(page, 12)).toBeFocused();
  const frame = await boxOf(row);
  const inView = async (at: number) => {
    const { x, width } = await boxOf(dot(page, at));
    return x >= frame.x && x + width <= frame.x + frame.width;
  };
  await expect.poll(() => inView(12)).toBe(true);
  await page.keyboard.press("Enter");
  await expect(dot(page, 12)).toHaveAttribute("aria-current", "true");
  await dot(page, 12).blur();
  await expect.poll(() => inView(12)).toBe(true);
  expect(await inView(1)).toBe(false);
});

test("the arrow keys reach every tab of a long row", async ({ page }) => {
  await open(page);
  const row = page.getByTestId("tabs");
  await row.getByRole("tab", { selected: true }).focus();
  await page.keyboard.press("End");
  const last = row.getByRole("tab", { name: "Page 20" });
  await expect(last).toBeFocused();
  await expect(last).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(row.getByRole("tab", { name: "Page 19" })).toBeFocused();
});

test("the time of useAutoAdvance fills the current one, waits for the focus and lets it go", async ({
  page,
}) => {
  await open(page);
  const row = page.getByTestId("timed");
  const fill = row.locator("[data-slot=page-dots-fill]");
  // Not by boxOf: at the start it is 0 px wide, which Safari's engine has no box for.
  const width = () => fill.evaluate((element) => element.getBoundingClientRect().width);
  await expect.poll(width).toBeGreaterThan(2);
  await row.getByRole("tab", { selected: true }).focus();
  await expect(fill).toHaveCSS("animation-play-state", "paused");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "After" })).toBeFocused();
  await expect(fill).toHaveCSS("animation-play-state", "running");
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test("the current one has the colour of a selection", async ({ page }) => {
    await open(page);
    const color = (slot: string) =>
      page
        .getByTestId("many")
        .locator(`[data-slot=page-dots-${slot}]`)
        .first()
        .evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(await color("fill")).toBe(await computedColor(page, "Highlight"));
    expect(await color("dot")).toBe(await computedColor(page, "CanvasText"));
  });
});
