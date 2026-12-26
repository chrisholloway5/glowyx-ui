import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const everywhere = { tag: "@engines" };
const { open } = itemPage("histogram");

const boxes = (parts: Locator) =>
  parts.evaluateAll((all) =>
    all
      .map((el) => el.getBoundingClientRect())
      .map(({ left, right, width, height }) => ({ left, right, width, height })),
  );

for (const dir of ["ltr", "rtl"] as const) {
  test(
    `bars touch, their areas are their counts, and the numbers stand at their edges: ${dir}`,
    everywhere,
    async ({ page }) => {
      await page.setViewportSize({ width: 800, height: 600 });
      await open(page, "Uneven", { dir });
      const bars = await boxes(page.locator("[data-slot=histogram-bar]"));
      expect(bars).toHaveLength(4);
      bars.slice(1).forEach(({ left }, i) => {
        const seam = left - (bars[i]?.right ?? 0);
        expect(seam).toBeGreaterThan(0.5);
        expect(seam).toBeLessThan(1.6);
      });
      const area = (i: number) => ((bars[i]?.width ?? 0) + 1) * (bars[i]?.height ?? 0);
      [50, 300, 100, 450].forEach((count, i) => {
        expect(area(i) / area(3), `bar ${i}`).toBeCloseTo(count / 450, 1);
      });

      const names = page.locator("[data-slot=histogram-index-label]");
      const shown = (await names.all()).slice(1, -1);
      const middles = await Promise.all(
        shown.map(async (name) => {
          const box = await name.boundingBox();
          return [await name.textContent(), (box?.x ?? 0) + (box?.width ?? 0) / 2] as const;
        }),
      );
      for (const [text, middle] of middles) {
        const edge = { 5: 1, 20: 2, 30: 3 }[Number(text)] ?? 0;
        expect(Math.abs(middle - (bars[edge]?.left ?? 0)), `${text}`).toBeLessThan(2);
      }
    },
  );
}

test(
  "a pointer anywhere on a bar means that bar, however wide it is",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await open(page, "Uneven");
    const bars = page.locator("[data-slot=histogram-bar]");
    const tooltip = page.locator("[data-slot=chart-tooltip]");
    const names = ["0 to under 5", "5 to under 20", "20 to under 30", "30 to 90"];
    for (const [i, name] of names.entries()) {
      const box = await bars.nth(i).boundingBox();
      if (!box) throw new Error("No bar");
      for (const share of [0.04, 0.5, 0.96]) {
        await page.mouse.move(box.x + box.width * share, box.y + box.height - 3);
        await expect(tooltip, `${name} at ${share}`).toContainText(name);
      }
    }
  },
);

test("goes from bar to bar with the arrow keys", everywhere, async ({ page }) => {
  await open(page, "Uneven");
  const slider = page.getByRole("slider", { name: "Visitors" });
  await slider.focus();
  await page.keyboard.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", "0 to under 5: Visitors 50 5.6%");
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "5 to under 20: Visitors 300 33.3%");
  await page.keyboard.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "30 to 90: Visitors 450 50%");
});

for (const width of [320, 240]) {
  test(`its numbers don't touch in a place ${width} wide`, everywhere, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    await open(page, "Many");
    const names = (await boxes(page.locator("[data-slot=histogram-index-label]:visible")))
      .filter((box) => box.width > 0)
      .sort((a, b) => a.left - b.left);
    expect(names.length).toBeGreaterThan(1);
    names.slice(1).forEach(({ left }, i) => {
      expect(left - (names[i]?.right ?? 0)).toBeGreaterThan(0);
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
