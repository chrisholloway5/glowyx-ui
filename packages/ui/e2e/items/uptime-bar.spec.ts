import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/uptime-bar.fixture");

for (const [width, count] of [
  [320, 30],
  [600, 60],
  [900, 90],
] as const) {
  test(`shows ${count} bars at ${width}px, says as many, and the keys reach no more`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 600 });
    await open(page);
    const strip = page.getByTestId("ltr");
    await expect(strip.locator("[data-slot=uptime-bar-bar]:visible")).toHaveCount(count);
    await expect(strip.locator("[data-slot=uptime-bar-start]")).toHaveText(`${count} days ago`, {
      useInnerText: true,
    });
    await expect(strip.getByRole("slider")).toHaveAttribute("max", String(count - 1));
  });
}

test("has the newest at the end side, and the arrows go the way of the page", async ({ page }) => {
  await open(page);
  const strip = page.getByTestId("rtl");
  const newest = await strip.locator("[data-status=down]").boundingBox();
  const root = await strip.boundingBox();
  expect((newest?.x ?? 99) - (root?.x ?? 0)).toBeLessThan(2);
  const now = await strip.locator("[data-slot=uptime-bar-end-label] bdi").boundingBox();
  expect((now?.x ?? 99) - (root?.x ?? 0)).toBeLessThan(2);
  const slider = strip.getByRole("slider");
  await slider.focus();
  await expect(slider).toHaveAttribute("aria-valuetext", "Day 90: Down");
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "Day 89: Up");
});

test("reads its ends in order in a page from the right", async ({ page }) => {
  await open(page);
  const start = page.getByTestId("rtl").locator("[data-slot=uptime-bar-start-lg]");
  // Where the number stands, against the end of the words.
  const [number, words] = await start.evaluate((element) => {
    const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode() as Text;
    const place = (from: number, to: number) => {
      const range = document.createRange();
      range.setStart(text, from);
      range.setEnd(text, to);
      return range.getBoundingClientRect().left;
    };
    return [place(0, 2), place(text.length - 3, text.length)];
  });
  expect(number).toBeLessThan(words as number);
});

test("keeps both ends at their sides in a narrow card, with a share between them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 230, height: 600 });
  await open(page);
  const strip = page.getByTestId("share");
  const box = async (name: string) => {
    const found = await strip.locator(`[data-slot=uptime-bar-${name}]`).boundingBox();
    return { x: 0, y: 0, width: 0, height: 0, ...found };
  };
  const [root, start, end] = [await box("bars"), await box("start"), await box("end-label")];
  expect(Math.abs(start.y - end.y)).toBeLessThan(2);
  expect(root.x + root.width - (end.x + end.width)).toBeLessThan(2);
});

test("is as high while it loads as with its days", async ({ page }) => {
  await open(page);
  const heights = await page
    .locator("[data-height]")
    .evaluateAll((all) =>
      all.map((one) => [one.getAttribute("data-height"), one.getBoundingClientRect().height]),
    );
  expect(heights).toHaveLength(12);
  for (let i = 0; i < heights.length; i += 2) expect(heights[i + 1]).toEqual(heights[i]);
});

test("shows which bar is picked in forced colours", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  const style = await page
    .getByTestId("share")
    .locator("[data-picked]")
    .evaluate((one) => getComputedStyle(one).outlineStyle);
  expect(style).toBe("solid");
});

test("leaves the bar in sight that its tooltip speaks of", async ({ page }) => {
  await open(page);
  const strip = page.getByTestId("ltr");
  await strip.getByRole("slider").focus();
  const bar = await strip.locator("[data-active]").boundingBox();
  const tip = await strip.locator("[data-slot=chart-tooltip]").boundingBox();
  const [top, bottom] = [bar?.y ?? 0, (bar?.y ?? 0) + (bar?.height ?? 0)];
  const above = (tip?.y ?? 0) + (tip?.height ?? 0) <= top;
  expect(above || (tip?.y ?? 0) >= bottom).toBe(true);
});
