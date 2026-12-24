import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/range-filter.fixture", "body{margin:0}");

test.use({ viewport: { width: 320, height: 900 } });

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not on the page");
  return { ...box, right: box.x + box.width, middle: box.x + box.width / 2 };
}

/** The x of both edges of what is drawn of the bars, by asking what lies under a point of the tallest. */
const cutOf = (scene: Locator) =>
  scene.locator("[data-slot=range-filter-bars-inside]").evaluate((bars) => {
    const { left, width } = bars.getBoundingClientRect();
    const [, right = 0, , start = 0] = getComputedStyle(bars)
      .clipPath.split(/[(\s)]+/)
      .slice(1)
      .map((part) => (part.endsWith("%") ? (Number.parseFloat(part) / 100) * width : 0));
    return [left + start, left + width - right];
  });

const commits = (page: Page) =>
  page.evaluate(() => (window as unknown as { commits: unknown[] }).commits);

for (const id of ["ltr", "rtl"]) {
  test(`the bars stand on the track and are cut under the thumbs, ${id}`, async ({ page }) => {
    await openPage(page);
    const scene = page.getByTestId(id);
    const track = await boxOf(scene.locator("[data-slot=slider-track]"));
    const bars = await boxOf(scene.locator("[data-slot=range-filter-bars]"));
    expect(Math.abs(bars.y + bars.height - track.y)).toBeLessThan(1);
    const thumbs = scene.locator("[data-slot=slider-thumb]");
    const middles = [await boxOf(thumbs.first()), await boxOf(thumbs.last())]
      .map(({ middle }) => middle)
      .sort((a, b) => a - b);
    const cut = await cutOf(scene);
    expect(Math.abs((cut[0] as number) - (middles[0] as number))).toBeLessThan(1);
    expect(Math.abs((cut[1] as number) - (middles[1] as number))).toBeLessThan(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

test("a drag to the end opens it, with one commit and a bubble on the way", async ({ page }) => {
  await openPage(page);
  const scene = page.getByTestId("ltr");
  const thumb = await boxOf(scene.locator("[data-slot=slider-thumb]").last());
  await page.mouse.move(thumb.middle, thumb.y + 10);
  await page.mouse.down();
  await page.mouse.move(thumb.middle + 30, thumb.y + 10, { steps: 4 });
  await page.mouse.move(319, thumb.y + 10, { steps: 4 });
  await expect(scene.getByText("500+", { exact: true })).toHaveCSS("opacity", "1");
  expect(await commits(page)).toEqual([]);
  await page.mouse.up();
  expect(await commits(page)).toEqual([[100, null]]);
  await expect(scene.getByRole("textbox", { name: "To" })).toHaveValue("");
});

test("numbers that cross hold back the form, and Enter sends the right ones", async ({ page }) => {
  await openPage(page);
  const form = page.getByTestId("form");
  await form.getByRole("textbox", { name: "From" }).fill("400");
  await form.getByRole("button", { name: "Search" }).click();
  await expect(form.getByRole("alert")).toBeVisible();
  expect(page.url()).not.toContain("min=");
  await form.getByRole("textbox", { name: "From" }).fill("40");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/min=40&max=350/);
});
